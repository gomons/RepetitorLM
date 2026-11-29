const { createHash, randomBytes, randomUUID } = require('node:crypto');
const { spawn } = require('node:child_process');
const { createWriteStream } = require('node:fs');
const { mkdir, rename, rm, stat } = require('node:fs/promises');
const { createServer } = require('node:net');
const { totalmem } = require('node:os');
const { dirname, join } = require('node:path');
const { Transform, Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { setTimeout: delay } = require('node:timers/promises');

const filename = 'gemma-4-12b-it-qat-q4_0.gguf';
const size = 6975879296;
const sha256 = '93567e57a8fe10b23569b9d9ec38cd005deedf71e29477c421a4b83f418a538b';
const source = 'https://huggingface.co/google/gemma-4-12B-it-qat-q4_0-gguf/resolve/29d097773436b69ff9feafd636ab4cf873786537/' + filename;

async function downloadModel(path, signal, onProgress) {
  await mkdir(dirname(path), { recursive: true });
  const temporary = path + '.' + randomUUID() + '.partial';
  try {
    const response = await fetch(source, { signal });
    if (!response.ok || !response.body) throw Error('Model download failed (HTTP ' + response.status + ')');
    const hash = createHash('sha256');
    let bytes = 0;
    const verify = new Transform({
      transform(chunk, encoding, callback) {
        bytes += chunk.length;
        if (bytes > size) return callback(Error('Model download exceeds expected size'));
        hash.update(chunk);
        onProgress(bytes);
        callback(null, chunk);
      }
    });
    await pipeline(Readable.fromWeb(response.body), verify, createWriteStream(temporary, { flags: 'wx' }), { signal });
    if (bytes !== size || hash.digest('hex') !== sha256) throw Error('Model checksum mismatch');
    signal.throwIfAborted();
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
}

async function modelPresent(path) {
  const info = await stat(path).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  return !!info?.isFile() && info.size === size;
}

function availablePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(error => error ? reject(error) : resolve(port));
    });
  });
}

const gemma4Sampling = { top_k: 64, top_p: 0.95, min_p: 0, repeat_penalty: 1 };

function createEngine(binary, model) {
  const key = randomBytes(32).toString('hex');
  const headers = { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' };
  let process, starting;
  async function start() {
    const port = await availablePort();
    const address = 'http://127.0.0.1:' + port;
    const contextSize = totalmem() >= 24 * 1024 ** 3 ? '32768' : '8192';
    const child = spawn(binary, ['--model', model, '--host', '127.0.0.1', '--port', String(port),
      '--ctx-size', contextSize, '--parallel', '1', '--reasoning-budget', '0', '--jinja', '--no-webui'],
      { cwd: dirname(binary), env: { ...global.process.env, LLAMA_API_KEY: key }, stdio: ['ignore', 'ignore', 'pipe'] });
    process = child;
    let diagnostics = '', failure;
    child.stderr.on('data', chunk => { diagnostics = (diagnostics + chunk).slice(-4000); });
    child.once('error', error => { failure = error; });
    child.once('exit', () => { if (process === child) { process = undefined; starting = undefined; } });
    try {
      for (let attempt = 0; attempt < 240; attempt++) {
        if (failure || child.exitCode !== null || child.signalCode) throw failure || Error(diagnostics || 'Inference engine exited');
        const health = await fetch(address + '/health', { headers, signal: AbortSignal.timeout(2000) }).catch(() => null);
        if (health?.ok) return address;
        await health?.body?.cancel();
        await delay(500);
      }
      throw Error('Timed out loading the local model');
    } catch (error) {
      child.kill();
      throw error;
    }
  }

  return {
    async chat(body, signal) {
      const address = await (starting ??= start().catch(error => { starting = undefined; throw error; }));
      signal.throwIfAborted();
      const { temperature, num_predict, top_k, top_p, min_p, repeat_penalty } = {
        ...gemma4Sampling, ...body.options
      };
      const payload = {
        messages: body.messages, stream: true, temperature, max_tokens: num_predict,
        top_k, top_p, min_p, repeat_penalty,
        response_format: body.format && { type: 'json_object', schema: body.format }
      };
      const upstream = await fetch(address + '/v1/chat/completions', {
        method: 'POST', headers, body: JSON.stringify(payload), signal
      });
      if (!upstream.ok) {
        const detail = await upstream.json().catch(() => ({}));
        throw Error(detail.error?.message || 'Inference engine returned HTTP ' + upstream.status);
      }
      return new Response(Readable.toWeb(Readable.from(translationEvents(upstream.body))), {
        headers: { 'Content-Type': 'application/x-ndjson' }
      });
    },
    stop() { process?.kill(); }
  };
}

async function* translationEvents(body) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      pending += decoder.decode(value, { stream: true });
      let newline;
      while ((newline = pending.indexOf('\n')) >= 0) {
        const line = pending.slice(0, newline).trim();
        pending = pending.slice(newline + 1);
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (data === '[DONE]') return;
        const event = JSON.parse(data);
        if (event.error) throw Error(event.error.message);
        const choice = event.choices?.[0];
        if (choice?.delta?.content) yield Buffer.from(JSON.stringify({ message: { content: choice.delta.content } }) + '\n');
        if (choice?.finish_reason) yield Buffer.from(JSON.stringify({ done: true, done_reason: choice.finish_reason }) + '\n');
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

module.exports = { filename, size, downloadModel, modelPresent, createEngine, translationEvents, gemma4Sampling };
