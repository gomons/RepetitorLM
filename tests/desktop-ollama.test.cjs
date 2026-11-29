const { test } = require('node:test');
const assert = require('node:assert/strict');
const { checkOllama } = require('../desktop/ollama.cjs');
const config = require('../web/static/config.json');

test('desktop Ollama setup distinguishes stopped and unavailable services', async () => {
  const offline = async () => { throw new TypeError('Connection refused'); };
  const stopped = await checkOllama(config, offline, async () => true);
  assert.equal(stopped.state, 'stopped');
  assert.equal(stopped.commands['Start Ollama'], 'ollama serve');
  const unavailable = await checkOllama(config, offline, async () => false);
  assert.equal(unavailable.state, 'unavailable');
  assert.equal(unavailable.commands.macOS, 'brew install ollama');
});

test('desktop Ollama setup checks minimum version and exact model tag', async () => {
  const version = async path => {
    assert.equal(path, '/api/version');
    return { version: '0.9.0' };
  };
  const outdated = await checkOllama(config, version);
  assert.equal(outdated.state, 'outdated');
  assert.equal(outdated.minimum, config.ollama_min_version);
  const model = config.defaults.model;
  const withModel = name => async path => path === '/api/version'
    ? { version: '0.100.0' } : { models: [{ name }] };
  const missing = await checkOllama(config, withModel('gemma4:e4b-it-qat'));
  assert.equal(missing.state, 'missing_models');
  assert.equal(missing.model_commands[model], 'ollama pull ' + model);
  const ready = await checkOllama(config, withModel(model));
  assert.equal(ready.state, 'ready');
});
