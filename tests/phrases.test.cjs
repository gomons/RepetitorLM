const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const app = fs.readFileSync(path.join(__dirname, '../web/static/app.js'), 'utf8');
const context = vm.createContext({ Intl, languageLocales: { Chinese: 'zh', Japanese: 'ja' } });
vm.runInContext(app.slice(app.indexOf('function phraseTokens('), app.indexOf('function formatPhrases(')), context);
const filter = (phrases, sentence, language = 'English') => Array.from(context.filterPhrases(phrases, sentence, language));

test('keeps expressions from the sentence and filters single words, duplicates and inventions', () => {
  assert.deepEqual(filter(['state', 'affairs', 'state of affairs', 'STATE OF AFFAIRS', 'break the ice'], 'Such is the state of affairs.'), ['state of affairs']);
});
test('does not count a contraction or hyphenated word as multiple words', () => {
  assert.deepEqual(filter(["don't", 'well-known', "don't give up", 'give up'], "I don't give up on well-known problems."), ["don't give up", 'give up']);
});
test('counts repeated words, supports Cyrillic and normalizes whitespace', () => {
  assert.deepEqual(filter(['out of the blue', 'very very'], 'Very very suddenly, out of the blue.'), ['out of the blue', 'very very']);
  assert.deepEqual(filter(['дела', 'бить баклуши'], 'Хватит бить баклуши.', 'Russian'), ['бить баклуши']);
  assert.deepEqual(filter(['state  of affairs'], 'The state of affairs.'), ['state  of affairs']);
});
test('rejects malformed entries', () => {
  assert.equal(context.filterPhrases([null, {}, { phrase: 'state of affairs', translation: '', explanation: '' }], 'state of affairs', 'English').length, 0);
  assert.throws(() => context.filterPhrases({}, 'Text', 'English'), /phrases array/);
});
test('empty extraction stays empty', () => {
  assert.deepEqual(filter([], 'The cat sleeps.'), []);
});

function pipeline(ask) {
  const sandbox = vm.createContext({
    Intl, config: { tasks: { phrase_extraction: { prompt: '{{text_language}}' }, phrase_explanation: { prompt: '{{explanation_language}}' } } },
    languageLocales: {}, libraryText: (_, english) => english,
    ask: async (node, task, messages, signal, publish, format, validate) => {
      const result = await ask(node, task, messages);
      validate?.(result);
      return result;
    }, lexicalLabels: () => ['Words', 'Phrases', 'Phrase', 'No phrases'], t: i => i === 17 ? 'Translation' : 'Explanation',
  });
  vm.runInContext(app.slice(app.indexOf('function tableCell('), app.indexOf('function markdownTableCell(')) + app.slice(app.indexOf('class LexicalExplanationError'), app.indexOf('function wordContext(')) + app.slice(app.indexOf('const phraseSchema='), app.indexOf('function resizeSource(')), sandbox);
  return sandbox;
}
test('extracts once, then processes only distinct multiword candidates separately', async () => {
  const requests = [], output = [];
  const ctx = pipeline(async (node, task, messages) => {
    requests.push({ task, messages });
    if (task === 'phrase_extraction') return JSON.stringify({ phrases: ['She', 'gave up', 'broke the ice', 'GAVE UP'] });
    return JSON.stringify({ phrase: requests.length === 2 ? 'give up' : 'break the ice', translation: 'Translation', explanation: 'Разъяснение смысла.' });
  });
  const node = { input: 'She gave up and broke the ice.', inputLanguage: 'English', explanationLanguage: 'Russian' };
  await ctx.buildPhrases(node, undefined, () => true, text => output.push(text));
  assert.deepEqual(requests.map(r => r.task), ['phrase_extraction', 'phrase_explanation', 'phrase_explanation']);
  assert.match(requests[1].messages[1].content, /Expression to analyze:\ngave up/);
  assert.match(requests[2].messages[1].content, /Expression to analyze:\nbroke the ice/);
  assert.deepEqual(Array.from(node.phrases, p => p.phrase), ['give up', 'break the ice']);
  assert.equal(output.length, 2);
});
test('also discards single words returned by the normalization stage', async () => {
  const ctx = pipeline(async (node, task) => JSON.stringify(task === 'phrase_extraction' ? { phrases: ['gave up'] } : { phrase: 'surrender', translation: 'сдаться', explanation: 'Разъяснение смысла.' }));
  const output = [];
  await ctx.buildPhrases({ input: 'She gave up.', inputLanguage: 'English', explanationLanguage: 'Russian' }, undefined, () => true, text => output.push(text));
  assert.deepEqual(output, ['No phrases']);
});

test('retries a phrase explanation in the interface language', async () => {
  let attempts = 0;
  const ctx = pipeline(async (node, task) => {
    if (task === 'phrase_extraction') return JSON.stringify({ phrases: ['at the last moment'] });
    const explanation = ++attempts === 1 ? 'Just before it was too late.' : 'Незадолго до того, как стало бы поздно.';
    return JSON.stringify({ phrase: 'at the last moment', translation: 'в последний момент', explanation });
  });
  const node = { input: 'We changed our minds at the last moment.', inputLanguage: 'English', explanationLanguage: 'Russian' };
  await ctx.buildPhrases(node, undefined, () => true, () => {});
  assert.equal(attempts, 2);
  assert.equal(node.phrases[0].explanation, 'Незадолго до того, как стало бы поздно.');
});
