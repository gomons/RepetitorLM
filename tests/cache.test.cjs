const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
test('request cache replays callbacks and misses for changed prompts or forced refresh',async()=>{
 const source=fs.readFileSync('web/static/app.js','utf8');let requests=0;
 const context=vm.createContext({Map,DOMException,load:()=>[],save(){},runtime:new Map(),config:{defaults:{model:'test'},tasks:{translation:{request:{}}}},fetch:async()=>{requests++;return {};},readTranslationStream:async(_,publish)=>{publish('answer');return 'answer';}});
 vm.runInContext(source.slice(source.indexOf('const llmResponseCache='),source.indexOf('function translationMessages')),context);
 const node={id:'a'},signal=new AbortController().signal,updates=[];
 await context.ask(node,'translation',[{content:'one'}],signal,t=>updates.push(t));
 await context.ask(node,'translation',[{content:'one'}],signal,t=>updates.push(t));
 assert.equal(requests,1);assert.deepEqual(updates,['answer','answer']);
 await context.ask(node,'translation',[{content:'two'}],signal);assert.equal(requests,2);
 context.runtime.set('a',{force:true});await context.ask(node,'translation',[{content:'one'}],signal);assert.equal(requests,3);
});
