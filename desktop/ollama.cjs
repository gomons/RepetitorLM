const { access } = require('node:fs/promises');
const { join } = require('node:path');
const { homedir } = require('node:os');

const origin = 'http://127.0.0.1:11434';
const install = { macOS: 'brew install ollama' };
const update = { macOS: 'brew upgrade ollama' };

function versionNumber(version) {
  return /^v?(\d+)\.(\d+)\.(\d+)(?:[-+].+)?$/.exec(version)?.slice(1).map(Number);
}

function olderThan(installed, minimum) {
  const difference = installed.map((part, index) => part - minimum[index]).find(part => part !== 0);
  return difference < 0;
}

function modelTag(model) {
  return model.split('/').at(-1).includes(':') ? model : model + ':latest';
}

async function query(path) {
  const response = await fetch(origin + path, { signal: AbortSignal.timeout(2000), redirect: 'error' });
  if (!response.ok) throw Error('Ollama HTTP ' + response.status);
  return response.json();
}

async function installedLocally() {
  const paths = ['/Applications/Ollama.app', join(homedir(), 'Applications/Ollama.app'),
    '/opt/homebrew/bin/ollama', '/usr/local/bin/ollama'];
  return (await Promise.all(paths.map(path => access(path).then(() => true, () => false)))).some(Boolean);
}

async function checkOllama(config, get = query, hasInstall = installedLocally) {
  const minimum = config.ollama_min_version;
  const fallback = config.defaults.model;
  const tasks = Object.values(config.tasks);
  const required = [...new Set(tasks.length ? tasks.map(task => task.request?.model ?? fallback) : [fallback])];
  const commandsFor = models => Object.fromEntries(models.map(model => [model, 'ollama pull ' + model]));
  const status = { minimum, model_commands: commandsFor(required) };
  let version;
  try {
    version = (await get('/api/version')).version;
  } catch (error) {
    if (error instanceof TypeError || error.name === 'TimeoutError') {
      return await hasInstall()
        ? { ...status, state: 'stopped', commands: { 'Start Ollama': 'ollama serve' } }
        : { ...status, state: 'unavailable', commands: install };
    }
    return { ...status, state: 'unknown_version', commands: update };
  }
  const installed = typeof version === 'string' && versionNumber(version);
  if (!installed) return { ...status, state: 'unknown_version', commands: update };
  if (olderThan(installed, versionNumber(minimum))) return { ...status, version, state: 'outdated', commands: update };
  try {
    const { models } = await get('/api/tags');
    const names = new Set(models.map(model => model?.name || model?.model).filter(name => typeof name === 'string').map(modelTag));
    const missing = required.filter(model => !names.has(modelTag(model)));
    if (missing.length) return { ...status, version, state: 'missing_models', model_commands: commandsFor(missing) };
  } catch {
    return { ...status, version, state: 'unknown_models' };
  }
  return { state: 'ready', minimum, version, models: required };
}

module.exports = { checkOllama, ollamaChat: (body, signal) => fetch(origin + '/api/chat', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal, redirect: 'error'
}) };
