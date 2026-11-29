const { app, BrowserWindow, protocol } = require('electron');
const { homedir } = require('node:os');
const { join } = require('node:path');
const { mkdir, readFile, readdir, rename, rm, writeFile } = require('node:fs/promises');
const { filename, size, downloadModel, modelPresent, createEngine, gemma4Sampling } = require('./inference.cjs');

const { checkOllama, ollamaChat } = require('./ollama.cjs');

const root = join(homedir(), '.repetitorlm');
const profile = join(root, 'profile');
const models = join(root, 'models');
const model = join(models, filename);
const settingsPath = join(profile, 'backend.json');
let backend = 'embedded', switching = false, config;
const origin = 'repetitor://app';
const engine = createEngine(join(__dirname, 'engine', 'llama-server'), model);
let window, download, ready = false, received = 0, error = '';
let quitting = false;

protocol.registerSchemesAsPrivileged([
  { scheme: 'repetitor', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }
]);

const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml' };
const assets = new Set(['index.html', 'app.js', 'common.js', 'stream.js', 'style.css', 'config.json',
  'favicon.svg', 'marked.min.js', 'purify.min.js']);

function beginDownload() {
  if (download || ready) return;
  const controller = new AbortController();
  received = 0;
  error = '';
  const finished = downloadModel(model, controller.signal, bytes => { received = bytes; })
    .then(() => { ready = true; })
    .catch(failure => { if (!controller.signal.aborted) error = failure.message; })
    .finally(() => { download = undefined; });
  download = { controller, finished };
}

async function route(request) {
  const url = new URL(request.url);
  if (url.host !== 'app') return new Response(null, { status: 404 });
  const path = url.pathname;
  if (request.method === 'POST') {
    if (path === '/desktop/backend') {
      const { backend: selected } = await request.json();
      if (!['embedded', 'ollama'].includes(selected) || switching) return Response.json({}, { status: 400 });
      switching = true;
      try {
        await writeFile(settingsPath + '.tmp', JSON.stringify({ backend: selected }), { mode: 0o600 });
        await rename(settingsPath + '.tmp', settingsPath);
        backend = selected;
        if (selected === 'ollama') {
          download?.controller.abort();
          engine.stop();
        }
        return Response.json({ backend });
      } finally {
        switching = false;
      }
    }
    if (path === '/download/start' && backend === 'embedded') {
      beginDownload();
      return Response.json({}, { status: 202 });
    }
    if (path === '/download/cancel') {
      download?.controller.abort();
      return Response.json({}, { status: 202 });
    }
    if (path === '/api/chat') {
      if (backend === 'ollama') return ollamaChat(await request.text(), request.signal);
      if (ready) return engine.chat(await request.json(), request.signal);
    }
    return new Response(null, { status: 404 });
  }
  if (request.method !== 'GET') return new Response(null, { status: 405 });
  if (path === '/download/status') return Response.json({ ready, downloading: !!download, received, size, error });
  if (path === '/api/setup') {
    const status = backend === 'ollama' ? await checkOllama(config) : { state: ready ? 'ready' : 'missing_models' };
    return Response.json({ ...status, desktop: true });
  }
  if (path === '/config.json') {
    const defaults = backend === 'embedded' ? {
      ...config.defaults, model: 'Gemma 4 12B IT QAT (GGUF)',
      options: { ...config.defaults.options, ...gemma4Sampling }
    } : config.defaults;
    return Response.json({ ...config, defaults, desktopBackend: backend });
  }

  const name = path === '/' ? (ready || backend === 'ollama' ? 'index.html' : 'setup.html') : path.slice(1);
  const setupAsset = ['setup.html', 'setup.js'].includes(name);
  if (!setupAsset && !assets.has(name)) return new Response(null, { status: 404 });
  const file = setupAsset ? join(__dirname, name) : join(__dirname, 'web', name);
  return new Response(await readFile(file), {
    headers: {
      'Content-Type': types[name.split('.').pop()] + '; charset=utf-8',
      'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
    }
  });
}

function openWindow() {
  window = new BrowserWindow({ width: 1120, height: 800, minWidth: 360, minHeight: 420,
    backgroundColor: '#171819', webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(origin + '/')) event.preventDefault();
  });
  window.once('closed', () => { window = undefined; });
  window.loadURL(origin + '/');
}

async function launch() {
  await mkdir(profile, { recursive: true, mode: 0o700 });
  app.setPath('userData', profile);
  if (!app.requestSingleInstanceLock()) return app.quit();
  await mkdir(models, { recursive: true });
  for (const name of await readdir(models)) {
    if (name.startsWith(filename + '.') && name.endsWith('.partial')) await rm(join(models, name), { force: true });
  }
  config = JSON.parse(await readFile(join(__dirname, 'web/config.json'), 'utf8'));
  try {
    if (JSON.parse(await readFile(settingsPath, 'utf8')).backend === 'ollama') backend = 'ollama';
  } catch (failure) {
    if (failure.code !== 'ENOENT' && !(failure instanceof SyntaxError)) throw failure;
  }
  ready = await modelPresent(model);
  await app.whenReady();
  protocol.handle('repetitor', async request => {
    try { return await route(request); }
    catch (failure) { return Response.json({ error: failure.message }, { status: 502 }); }
  });
  app.on('second-instance', () => {
    if (!window) openWindow();
    else { window.restore(); window.focus(); }
  });
  app.on('activate', () => { if (!window) openWindow(); });
  app.on('window-all-closed', () => app.quit());
  openWindow();
}

app.on('before-quit', event => {
  engine.stop();
  if (download && !quitting) {
    event.preventDefault();
    quitting = true;
    download.controller.abort();
    download.finished.finally(() => app.quit());
  }
});

launch().catch(async failure => {
  await app.whenReady();
  require('electron').dialog.showErrorBox('RepetitorLM', failure.message);
  app.exit(1);
});
