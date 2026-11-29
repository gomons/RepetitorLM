const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const staticDir = join(__dirname, '../web/static');
const app = readFileSync(join(staticDir, 'app.js'), 'utf8');
const config = JSON.parse(readFileSync(join(staticDir, 'config.json'), 'utf8'));
for (const task of Object.values(config.tasks)) task.prompt = task.prompt.join(' ');

test('word lookup distinguishes homographs using the local sentence', async () => {
 const calls = [];
 const ctx = vm.createContext({
  config, t: String, libraryText: (_, english) => english, translationWords: word => [word], formatWord: () => '',
  ask: async (_, task, messages, signal, publish, format, validate) => {
   const content = messages[1].content;
   calls.push({ task, content });
   const tool = content.includes('The saw was rusty.');
   if (task === 'word_base') return tool ? 'saw' : 'see';
   if (task === 'word_translation') return tool ? 'пила' : 'видеть';
   if (task === 'word_explanation') {
    const result = messages[0].content.includes('A translation alone') ? 'Режущий инструмент с зубьями.' : tool ? 'пила' : 'Воспринимать предметы зрением.';
    validate(result);
    return result;
   }
   return 'Inflection';
  }
 });
 vm.runInContext(app.slice(app.indexOf('class LexicalExplanationError'), app.indexOf('const phraseSchema=')), ctx);
 const nodes = ['She saw a bird.', 'The saw was rusty.'].map(context => ({
  input: 'saw', context, source: 'Unrelated original text', inputLanguage: 'English',
  explanationLanguage: 'Russian'
 }));
 for (const node of nodes) {
  await ctx.buildWords(node, new AbortController().signal, () => true, () => {});
 }
 assert.notEqual(calls[0].content, calls.findLast(call => call.task === 'word_base').content);
 const translations = calls.filter(call => call.task === 'word_translation');
 assert.deepEqual(translations.map(call => call.content), [
  'Dictionary headword: see\n\nContext for sense selection only:\nWord: saw\nAnalyzed sentence: She saw a bird.',
  'Dictionary headword: saw\n\nContext for sense selection only:\nWord: saw\nAnalyzed sentence: The saw was rusty.'
 ]);
 assert.ok(calls.every(call => !call.content.includes('Unrelated original text')));
 assert.deepEqual(nodes.map(node => node.wordResult.translation), ['видеть', 'пила']);
 assert.equal(calls.filter(call=>call.task==='word_explanation').length,3);
 assert.equal(nodes[1].wordResult.definition,'Режущий инструмент с зубьями.');
});

test('word popup requests distinct translations for a headword and its inflected form', async()=>{
 const calls=[];
 const responses={word_base:'be',word_translation:'быть',word_explanation:'Служит для выражения состояния.',word_form_explanation:'Вспомогательный глагол в прошедшем времени.',word_form_translation:'были'};
 const ctx=vm.createContext({
  config,t:String,translationWords:word=>[word],formatWord:()=>'',libraryText:(_,english)=>english,
  ask:async (_,task,messages,signal,publish,format,validate)=>{
   calls.push([task,messages[1].content]);
   const text=responses[task];
   validate?.(text);
   return text;
  }
 });
 vm.runInContext(app.slice(app.indexOf('class LexicalExplanationError'),app.indexOf('const phraseSchema=')),ctx);
 const node={input:'were',context:'We were already planning to cancel.',inputLanguage:'English',explanationLanguage:'Russian',separateForm:true};
 await ctx.buildWords(node,new AbortController().signal,()=>true,()=>{});
 assert.match(calls.find(([task])=>task==='word_translation')[1],/^Dictionary headword: be/);
 assert.match(calls.find(([task])=>task==='word_form_translation')[1],/^Translate this form: were/);
 assert.equal(node.wordResult.translation,'быть');
 assert.equal(node.wordResult.formTranslation,'были');
});

function setupGrammar(ask){
 const ctx=vm.createContext({config,ask,sentences:text=>[text],identifyLanguage:async()=> 'English',libraryText:(_,en)=>en});
 vm.runInContext(app.slice(app.indexOf('function tableCell('),app.indexOf('function markdownTableCell('))+
  app.slice(app.indexOf('function grammarMessages('),app.indexOf('async function checkInstructionScope('))+
  app.slice(app.indexOf('function wordAnalysisMode('),app.indexOf('const savedWords=')),ctx);
 return ctx;
}

test('structured word annotations reject invalid, missing and duplicate rows',()=>{
 const ctx=setupGrammar();
 const a={index:0,role:'Pronoun',translation:'это'};
 const b={index:1,role:'Verb',translation:'есть'};
 for(const rows of [[a],[a,a],[a,{...b,index:2}],[a,{...b,index:1.5}],[a,{...b,role:''}],[a,{...b,translation:2}]]){
  assert.throws(()=>ctx.grammarWordAnnotations(JSON.stringify({rows}),2),/Invalid word analysis/);
 }
 const ordered=ctx.grammarWordAnnotations(JSON.stringify({rows:[b,a]}),2);
 assert.equal(ordered[0].index,0);
 assert.equal(ordered[1].index,1);
});

test('word-by-word mode preserves repeated and function words and builds Markdown columns',async()=>{
 const requests=[];
 const ctx=setupGrammar(async (_,task,messages,signal,publish,format,validate)=>{
  requests.push(task);
  if(task==='grammar_focused')return 'A direct answer.';
  const content=JSON.parse(messages[1].content);
  assert.deepEqual(content.tokens,[{index:0,word:'It'},{index:1,word:'is'},{index:2,word:'what'},{index:3,word:'it'},{index:4,word:'is'}]);
  assert.equal(content.translate,true);
  assert.equal(format.properties.rows.items.properties.index.type,'integer');
  const rows=content.tokens.map(({index})=>({index,role:'role | label',translation:'слово'})).reverse();
  const result=JSON.stringify({rows});
  await validate(result);
  return result;
 });
 const node={input:'It is what it is.',inputLanguage:'English',explanationLanguage:'Russian'};
 const signal=new AbortController().signal;
 let output;
 await ctx.buildGrammar({...node,instruction:'Разбор и перевод каждого слова.'},signal,()=>true,text=>{output=text;});
 assert.match(output,/\| Word \| Role \| Translation \|\n\| --- \| --- \| --- \|/);
 assert.equal(output.split('\n').filter(line=>line.startsWith('| is |')).length,2);
 assert.ok(output.includes('role \\| label'));
 await ctx.buildGrammar({...node,instruction:'Explain every word and add a note about repetition.'},signal,()=>true,text=>{output=text;});
 assert.match(output,/A direct answer\./);
 assert.deepEqual(requests,['grammar_words','grammar_focused']);
});

test('grammar retries English prose under Russian quotations and publishes only valid Russian analysis',async()=>{
 const prompts=[];
 const ctx=setupGrammar(async (_,task,messages,signal,publish,format,validate)=>{
  prompts.push(messages[0].content);
  const value=prompts.length===1?'**Мы собирались** shows an intention.':'Глагол выражает намерение.';
  await validate(value);
  return value;
 });
 const published=[];
 await ctx.buildGrammar({input:'Мы собирались уехать.',inputLanguage:'Russian',explanationLanguage:'English'},
  new AbortController().signal,()=>true,text=>published.push(text));
 assert.equal(prompts.length,2);
 assert.match(prompts[1],/по-русски/);
 assert.deepEqual(published,['## Предложение 1\n\nГлагол выражает намерение.']);
});
