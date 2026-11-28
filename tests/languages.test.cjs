const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const app = fs.readFileSync(path.join(__dirname, '../web/static/app.js'), 'utf8');
function readFunction(start, end) { return app.slice(app.indexOf(start), app.indexOf(end)); }
function setup() {
  const calls = [];
  const sandbox = vm.createContext({
    sentences: text => text.split(/(?<=[.!?])\s+/), uiLanguage: 'Russian', runtime: new Map(), AbortController,
    cancel() {}, resetChildren() {}, renderTree() {}, remember() {}, paint() {},
    actionKey: n => n.explanationLanguage,
    detectInputLanguage: async n => { n.inputLanguage = 'English'; },
    buildWords: async n => calls.push(['words', n.explanationLanguage]),
    buildPhrases: async n => calls.push(['phrases', n.explanationLanguage]),
    grammarMessages: n => [{ content: n.inputLanguage }],
    ask: async (n, task, messages) => { calls.push([task, messages[0].content]); return 'Analysis'; },
  });
  vm.runInContext(readFunction('function wordAnalysisMode(', 'const savedWords='), sandbox);
  vm.runInContext(readFunction('async function run(n,', 'function translationWords('), sandbox);
  return { sandbox, calls };
}
test('refresh uses current app language instead of saved explanation language', async () => {
  const { sandbox, calls } = setup();
  await sandbox.run({ id: 'words', kind: 'vocabulary', explanationLanguage: 'English' });
  await sandbox.run({ id: 'phrases', kind: 'phrases', explanationLanguage: 'English' });
  assert.deepEqual(calls, [['words', 'Russian'], ['phrases', 'Russian']]);
});
test('grammar receives sentence language even when app language differs', async () => {
  const { sandbox, calls } = setup();
  await sandbox.run({ id: 'grammar', kind: 'grammar', input: 'First sentence. Second sentence.', explanationLanguage: 'Russian' });
  assert.deepEqual(calls, [['grammar', 'English'], ['grammar', 'English']]);
});
test('language reconciliation updates only word and phrase nodes', async () => {
  const changed = [];
  const sandbox = vm.createContext({ config: {}, uiLanguage: 'Russian', queueMicrotask,
    roots: [{ kind: 'translation', children: [
      { kind: 'vocabulary', explanationLanguage: 'English' },
      { kind: 'phrases', explanationLanguage: 'English' },
      { kind: 'grammar', explanationLanguage: 'English' },
    ] }], changeActionLanguage: (node, field, value) => changed.push([node.kind, field, value]),
  });
  vm.runInContext(readFunction('let explanationSyncQueued=', 'function renderTree()'), sandbox);
  sandbox.scheduleExplanationSync();
  await new Promise(resolve => queueMicrotask(resolve));
  assert.deepEqual(changed, [['vocabulary', 'explanationLanguage', 'Russian'], ['phrases', 'explanationLanguage', 'Russian']]);
});
