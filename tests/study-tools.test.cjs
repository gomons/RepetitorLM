const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const staticDir = path.join(__dirname, '../web/static');
const app = fs.readFileSync(path.join(staticDir, 'app.js'), 'utf8');
const config = JSON.parse(fs.readFileSync(path.join(staticDir, 'config.json'), 'utf8'));
const snippet = (start, end) => app.slice(app.indexOf(start), app.indexOf(end));

test('system formatting matches the task without changing the user message', () => {
 const ctx = vm.createContext({ config });
 vm.runInContext(snippet('function formatRequestMessages(', 'async function ask('), ctx);
 const messages = [{ role: 'system', content: 'Task prompt' }, { role: 'user', content: 'Original' }];

 for (const [task, format, expected] of [
  ['grammar', undefined, /Use Markdown/],
  ['word_base', undefined, /Return plain text/],
  ['phrase_explanation', { type: 'object' }, /Return valid JSON/]
 ]) {
  const result = ctx.formatRequestMessages(task, messages, format);
  assert.match(result[0].content, /^Task prompt/);
  assert.match(result[0].content, expected);
  assert.equal(result[1], messages[1]);
 }
 assert.equal(messages[0].content, 'Task prompt');
});

test('CSV keeps context, entry type, and both word forms in stable columns', () => {
 const ctx = vm.createContext({});
 vm.runInContext(snippet('function wordContextExcerpt(', 'async function openWordPopup(') +
  snippet('function wordCsv(', 'function dictionaryEntryForm('), ctx);
 const csv = ctx.wordCsv([
  { kind: 'form', word: 'changed', lemma: 'change', definition: 'Past tense',
   context: 'we changed "plans", again\nlast night', sentence: 'We changed plans.', labels: ['Study'] },
  { word: 'discovered', base: 'discover', context: '', sentence: 'We discovered it.', labels: [] }
 ]);
 assert.ok(csv.startsWith('\uFEFF'));
 assert.match(csv, /"Context","Entry type","Original form","Base form","Form explanation","Source sentence"/);
 assert.ok(csv.includes('"we changed ""plans"", again\nlast night","form","changed","change","Past tense","We changed plans."'));
 assert.ok(csv.endsWith('"","word","discovered","discover","","We discovered it."'));
});

test('repeating an identical grammar request keeps both analyses', () => {
 let nextId = 0;
 const calls = [];
 const ctx = vm.createContext({
  uiLanguage: 'Russian',
  crypto: { randomUUID: () => String(++nextId) },
  actionKey: node => node.instruction,
  renderTree() {},
  run(node) { calls.push(node.id); }
 });
 vm.runInContext(snippet('function createBranch(', 'function lexicalLabels('), ctx);
 const parent = { kind: 'translation', text: 'We left.', language: 'English', children: [] };
 const first = ctx.createBranch(parent, 'grammar', parent.text, { instruction: 'Tense' });
 const second = ctx.createBranch(parent, 'grammar', parent.text, { instruction: 'Tense' });

 assert.notEqual(first.id, second.id);
 assert.deepEqual(parent.children, [second, first]);
 assert.deepEqual(calls, [first.id, second.id]);
});

test('an out-of-scope focus stops before generating a grammar result', async () => {
 const tasks = [];
 const runtime = new Map();
 const ctx = vm.createContext({
  AbortController, runtime, uiLanguage: 'Russian',
  config: { tasks: { instruction_scope: { prompt: 'Classify only' } } },
  ask: async (_, task) => { tasks.push(task); return '{"allowed":false}'; },
  cancel() {}, resetChildren() {}, renderTree() {}, remember() {}, paint() {},
  actionKey: () => 'grammar-request',
  detectInputLanguage() { assert.fail('Rejected request reached language detection'); },
  buildGrammar() { assert.fail('Rejected request reached grammar generation'); }
 });
 vm.runInContext(snippet('async function checkInstructionScope(', 'function translationWords('), ctx);
 const node = { id: 'grammar', kind: 'grammar', input: 'We left.', instruction: 'Write a song' };
 await ctx.run(node);
 assert.deepEqual(tasks, ['instruction_scope']);
 assert.equal(node.text, '');
 assert.equal(runtime.get(node.id).busy, false);
 assert.match(runtime.get(node.id).error, /Запрос не относится/);
});

test('reopening an identical completed translation preserves its grammar children', () => {
 const calls = [];
 const ctx = vm.createContext({
  $: id => ({ value: id==='targetLanguage'?'English':'' }),
  uiLanguage: 'Russian',
  crypto: { randomUUID: () => 'new' },
  actionKey: () => 'same',
  runtime: new Map(),
  renderTree() {},
  remember() {},
  run(node) { calls.push(node); }
 });
 vm.runInContext(snippet('function createBranch(', 'function lexicalLabels('), ctx);
 const grammar={kind:'grammar',text:'An explanation.'};
 const translation={id:'previous',kind:'translation',cacheKey:'same',text:'We left.',children:[grammar]};
 const parent={kind:'source',text:'Мы ушли.',children:[{id:'other'},translation]};

 assert.equal(ctx.createBranch(parent,'translation'),translation);
 assert.deepEqual(parent.children,[translation,{id:'other'}]);
 assert.deepEqual(translation.children,[grammar]);
 assert.equal(calls.length,0);

 translation.resultState='failed';
 ctx.createBranch(parent,'translation');
 assert.deepEqual(calls,[translation]);
});

test('submitting a changed source cannot use the previous text’s detected language', async () => {
 const ctx = vm.createContext({
  $: () => ({ value: 'Kocham ten film.' }), remember() {}, paintSourceLanguage() {},
  root: { text:'We left.', detectedLanguage:'English', language:'English', children:[] },
  roots: [], detectedLanguages:new Map(), AbortController, languageJob:null,
  identifyLanguage:async text=>{
   assert.equal(text,'Kocham ten film.');
   return 'Polish';
  }
 });
 vm.runInContext(snippet('function requestLanguage(', 'function scheduleLanguage(')+
  snippet('function snapshot(', 'function sentences('),ctx);
 assert.equal(ctx.snapshot().detectedLanguage,undefined);
 assert.equal(await ctx.requestLanguage('Kocham ten film.'),'Polish');
 assert.equal(ctx.root.language,'Polish');
});

test('failed streams and a reload during generation never expose partial output as complete', async () => {
 const runtime=new Map();
 const ctx=vm.createContext({
  AbortController, runtime, uiLanguage:'English', t:()=> 'Stopped',
  resetChildren() {}, cancel() {}, renderTree() {}, remember() {}, paint() {},
  actionKey:()=> 'key', detectInputLanguage:async()=>{}, translationMessages:()=>[],
  ask:async (_node,_task,_messages,_signal,publish)=>{
   publish('Partial output');
   throw Error('Connection ended before translation completed.');
  }
 });
 vm.runInContext(snippet('function restoreInterruptedResults(', 'function remember(')+
  snippet('async function run(', 'function translationWords('),ctx);
 const node={id:'translation',kind:'translation',text:''};
 await ctx.run(node);
 assert.equal(node.resultState,'failed');
 assert.equal(node.text,'');
 assert.match(runtime.get(node.id).error,/Connection ended/);

 const finished={resultState:'complete',text:'Finished result'};
 const pending={resultState:'pending',text:'Partial output',children:[finished]};
 ctx.restoreInterruptedResults({children:[pending]});
 assert.equal(pending.resultState,'interrupted');
 assert.equal(pending.text,'');
 assert.equal(finished.text,'Finished result');
});

test('proxy error bodies keep the status and preserve any Ollama JSON detail', async () => {
 const ctx=vm.createContext({});
 vm.runInContext(fs.readFileSync(path.join(staticDir,'stream.js'),'utf8'),ctx);
 await assert.rejects(ctx.readTranslationStream(new Response('<html>Proxy unavailable</html>',{status:502})),/HTTP 502/);
 await assert.rejects(ctx.readTranslationStream(new Response('{"error":"Model missing"}',{status:404})),/HTTP 404: Model missing/);
});

test('late language detection does not overwrite the label for a newer source', async () => {
 let finish;
 const owner={text:'We left.',language:'auto'};
 const ctx=vm.createContext({
  roots:[owner], clearTimeout() {}, languageTimer:null, paintSourceLanguage() {},
  requestLanguage:()=>new Promise(resolve=>{finish=resolve;})
 });
 vm.runInContext(snippet('async function detectInputLanguage(', 'function snapshot('),ctx);
 const node={kind:'translation',input:owner.text};
 const pending=ctx.detectInputLanguage(node,new AbortController().signal);
 owner.text='Kocham ten film.';
 owner.detectedLanguage=owner.language='Polish';
 finish('English');
 await pending;
 assert.equal(node.inputLanguage,'English');
 assert.equal(owner.language,'Polish');
 assert.equal(owner.detectedLanguage,'Polish');
});

function lifecycleHarness(ask, roots) {
 const calls=[];
 const ctx=vm.createContext({
  AbortController, roots, uiLanguage:'English', t:()=> 'Stopped',
  actionKey:()=> 'key', detectInputLanguage:async()=>{}, translationMessages:()=>[],
  buildGrammar:(node,signal,active,publish)=>ask(node,'grammar',[],signal,publish),
  ask, renderTree() { calls.push('render'); }, remember() { calls.push('save'); }, paint() {}
 });
 vm.runInContext(snippet('function resetChildren(', 'const detectedLanguages=')+
  snippet('function removeBranch(', 'let explanationSyncQueued=')+
  snippet('async function run(', 'function translationWords('),ctx);
 return {ctx,calls,hasRuntime:id=>vm.runInContext('runtime.has('+JSON.stringify(id)+')',ctx)};
}

test('removing a nested branch releases pending runtime state and ignores late failure', async () => {
 let reject,signal;
 const pending={id:'nested',kind:'grammar',text:'',children:[]};
 const group={id:'group',kind:'grammar-group',children:[pending]};
 const owner={id:'translation',kind:'translation',children:[group]};
 const root={id:'root',kind:'source',children:[owner]};
 const {ctx,calls,hasRuntime}=lifecycleHarness((node,_task,_messages,requestSignal)=>new Promise((_,fail)=>{
  assert.equal(node,pending);
  signal=requestSignal;
  reject=fail;
 }),[root]);

 const result=ctx.run(pending);
 await new Promise(setImmediate);
 assert.equal(hasRuntime(pending.id),true);
 ctx.removeBranch(owner,group);
 assert.equal(signal.aborted,true);
 assert.equal(hasRuntime(pending.id),false);
 assert.equal(owner.children.length,0);
 const callsAfterRemoval=calls.length;
 reject(new DOMException('Aborted','AbortError'));
 await result;
 assert.equal(calls.length,callsAfterRemoval);
 assert.equal(hasRuntime(pending.id),false);
});

test('stopping a live branch keeps it available for a clean retry', async () => {
 let first=true;
 const node={id:'translation',kind:'translation',text:'',children:[]};
 const owner={id:'root',kind:'source',children:[node]};
 const {ctx,hasRuntime}=lifecycleHarness((_node,_task,_messages,signal,publish)=>{
  if(!first)return Promise.resolve('A finished translation.');
  first=false;
  publish('Unfinished fragment');
  return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}));
 },[owner]);

 const result=ctx.run(node);
 await new Promise(setImmediate);
 ctx.cancel(node);
 await result;
 assert.equal(node.resultState,'interrupted');
 assert.equal(node.text,'');
 assert.equal(hasRuntime(node.id),true);
 assert.equal(owner.children[0],node);
 await ctx.run(node);
 assert.equal(node.resultState,'complete');
 assert.equal(node.text,'A finished translation.');
});
