#!/usr/bin/env python3
import http.client
import pathlib
import mimetypes
import json
import re
import shutil
import shlex
from contextlib import closing
from urllib.parse import urlsplit
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = 8766
ROOT = pathlib.Path(__file__).resolve().parent / 'static'
ALLOWED = {'/api/chat', '/api/generate', '/v1/chat/completions', '/v1/completions', '/api/show', '/api/embed', '/api/tags', '/v1/models'}

OLLAMA_INSTALL = {
    'Windows': 'winget install --exact --id Ollama.Ollama',
    'Linux': 'curl -fsSL https://ollama.com/install.sh | sh',
    'macOS': 'brew install ollama',
}
OLLAMA_UPDATE = {
    **OLLAMA_INSTALL,
    'Windows': 'winget upgrade --exact --id Ollama.Ollama',
    'macOS': 'brew upgrade ollama',
}


def ollama_json(path):
    with closing(http.client.HTTPConnection('127.0.0.1', 11434, timeout=2)) as connection:
        connection.request('GET', path)
        response = connection.getresponse()
        if response.status != 200:
            raise ValueError(f'Ollama returned HTTP {response.status}')
        data = json.load(response)
        if not isinstance(data, dict):
            raise ValueError('Unexpected Ollama response')
        return data


def version_number(value):
    match = re.fullmatch(r'v?(\d+)\.(\d+)\.(\d+)(?:[-+].+)?', str(value))
    return tuple(map(int, match.groups())) if match else None


def model_tag(model):
    return model if ':' in model.rsplit('/', 1)[-1] else model + ':latest'


def check_ollama(config):
    minimum = config.get('ollama_min_version', '0.31.0')
    default_model = config['defaults']['model']
    required = {task.get('request', {}).get('model', default_model)
                for task in config['tasks'].values()} or {default_model}
    pulls = {model: 'ollama pull ' + shlex.quote(model) for model in sorted(required)}
    status = {'minimum': minimum, 'model_commands': pulls}
    try:
        version = ollama_json('/api/version').get('version')
    except OSError:
        installed = shutil.which('ollama') is not None
        return {**status, 'state': 'stopped' if installed else 'unavailable',
                'commands': {'Start Ollama': 'ollama serve'} if installed else OLLAMA_INSTALL}
    except (ValueError, http.client.HTTPException):
        return {**status, 'state': 'unknown_version', 'commands': OLLAMA_UPDATE}

    number = version_number(version)
    if number is None:
        return {**status, 'state': 'unknown_version', 'commands': OLLAMA_UPDATE}
    status['version'] = version
    if number < version_number(minimum):
        return {**status, 'state': 'outdated', 'commands': OLLAMA_UPDATE}

    try:
        models = ollama_json('/api/tags').get('models')
        if not isinstance(models, list):
            raise ValueError('Unexpected model list')
        installed = {model_tag(name) for entry in models if isinstance(entry, dict)
                     for name in [entry.get('name') or entry.get('model')]
                     if isinstance(name, str)}
    except (OSError, ValueError, http.client.HTTPException):
        return {**status, 'state': 'unknown_models'}

    missing = [model for model in pulls if model_tag(model) not in installed]
    if missing:
        return {**status, 'state': 'missing_models',
                'model_commands': {model: pulls[model] for model in missing}}
    return {'minimum': minimum, 'version': version, 'state': 'ready',
            'models': sorted(required)}


def startup_status():
    with (ROOT / 'config.json').open(encoding='utf-8') as config:
        return check_ollama(json.load(config))


STATUS_MESSAGES = {
    'stopped': 'Ollama is installed but its server is not running.',
    'unavailable': 'Ollama is not running and its command was not found on PATH.',
    'unknown_version': 'Could not verify the Ollama version.',
    'outdated': 'Ollama {version} is too old. RepetitorLM requires {minimum} or newer.',
    'unknown_models': 'Could not read the list of installed Ollama models.',
    'missing_models': 'Download the missing Ollama models:',
    'ready': 'Ollama {version} is ready.',
}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        name = {'/': 'index.html', '/debug': 'debug.html'}.get(path, path.lstrip('/'))
        file = ROOT / name
        # Serve only direct static files, never paths outside this directory.
        if file.parent == ROOT and file.is_file():
            data = file.read_bytes()
            self.send_response(200)
            kind = mimetypes.guess_type(file.name)[0] or 'application/octet-stream'
            self.send_header('Content-Type', kind + '; charset=utf-8')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        elif path == '/api/setup':
            data = json.dumps(startup_status()).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        elif self.path == '/api/tags':
            self.proxy('GET', self.path)
        else:
            self.send_error(404)

    def do_POST(self):
        if self.headers.get('Origin') not in (None, f'http://127.0.0.1:{PORT}', f'http://localhost:{PORT}'):
            self.send_error(403)
            return
        if self.path not in ALLOWED:
            self.send_error(404)
            return
        self.proxy('POST', self.path)

    def proxy(self, method, path):
        conn = http.client.HTTPConnection('127.0.0.1', 11434, timeout=600)
        started = False
        try:
            size = int(self.headers.get('Content-Length', 0))
            if size > 8 * 1024 * 1024:
                self.send_error(413)
                return
            body = self.rfile.read(size) if method == 'POST' else None
            conn.request(method, path, body=body, headers={'Content-Type': 'application/json'})
            res = conn.getresponse()
            self.send_response(res.status)
            self.send_header('Content-Type', res.getheader('Content-Type', 'application/json'))
            self.send_header('Connection', 'close')
            self.end_headers()
            started = True
            self.close_connection = True
            while chunk := res.read1(65536):
                self.wfile.write(chunk)
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as exc:
            if not started:
                self.send_error(502, str(exc))
        finally:
            conn.close()

if __name__ == '__main__':
    print(f'RepetitorLM: http://127.0.0.1:{PORT}', flush=True)
    status = startup_status()
    print(STATUS_MESSAGES[status['state']].format(**status), flush=True)
    for rows in (status.get('commands', {}), status.get('model_commands', {})):
        for label, command in rows.items():
            print(f'  {label}: {command}', flush=True)
    if status['state'] in {'outdated', 'unknown_version'}:
        print('For Ollama Desktop, update in the app or reinstall from '
              'https://ollama.com/download. Restart Ollama after updating.', flush=True)
    ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
