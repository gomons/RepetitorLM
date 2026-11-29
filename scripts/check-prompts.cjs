const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { createHash } = require('node:crypto');
const vm = require('node:vm');

const staticDir = join(__dirname, '..', 'web', 'static');
const app = readFileSync(join(staticDir, 'app.js'), 'utf8');
const rawConfig = readFileSync(join(staticDir, 'config.json'), 'utf8');
const config = JSON.parse(rawConfig);
for (const task of Object.values(config.tasks)) task.prompt = task.prompt.join(' ');
const [, , model = config.defaults.model, ...selectedCases] = process.argv;
let responses;
const sandbox = vm.createContext({
 config, uiLanguage: 'Russian', t: String, libraryText: ru => ru, runtime: new Map(), DOMException,
 load: () => [], save() {},
 sentences: text => [...new Intl.Segmenter(undefined, {granularity:'sentence'}).segment(text)]
  .map(item => item.segment.trim()).filter(Boolean),
 fetch: async (_, options) => {
  const body = JSON.parse(options.body);
  const response = await fetch('http://127.0.0.1:11434/api/chat', {
   ...options, signal: AbortSignal.timeout(120_000),
   body: JSON.stringify({...body,model,stream:false})
  });
  if (!response.ok) throw Error(`Ollama HTTP ${response.status}: ${await response.text()}`);
  const data = await response.json();
  responses.push({ model: data.model || model, content: data.message.content });
  return data;
 },
 readTranslationStream: async data => data.message.content
});
const range = (from, to) => {
 const start=app.indexOf(from);
 const end=app.indexOf(to,start);
 if(start<0||end<=start)throw Error('Cannot locate app functions: '+from+' → '+to);
 return app.slice(start,end);
};
vm.runInContext([
 range('async function identifyLanguage(', 'function requestLanguage('),
 range('const llmResponseCache=', 'async function run(n,'),
 range('function translationWords(', 'const phraseSchema='),
 range('function lexicalLabels(', 'function openVocabulary('),
 range('const phraseSchema=', 'function syncSourceCollapse('),
 range('function wordAnalysisMode(', 'const savedWords=')
].join('\n'), sandbox);

const signal = new AbortController().signal;
const translate = (input,language,instruction='') => {
 const node={input,language,instruction,kind:'translation'};
 return sandbox.ask(node,'translation',sandbox.translationMessages(node),signal);
};
const word = async (input,context,inputLanguage,explanationLanguage) => {
 const node={input,context,inputLanguage,explanationLanguage};
 await sandbox.buildWords(node,signal,()=>true,()=>{});
 if (node.wordFailed) throw Error('Word lookup failed');
 return node.wordResult;
};
const idiom = async (input,inputLanguage,explanationLanguage) => {
 const node={input,inputLanguage,explanationLanguage};
 await sandbox.buildPhrases(node,signal,()=>true,()=>{});
 return node.phrases;
};
const grammar = async (input,inputLanguage,instruction='') => {
 const node={input,inputLanguage,instruction,explanationLanguage:'Russian',kind:'grammar'};
 let result;
 await sandbox.buildGrammar(node,signal,()=>true,text=>{result=text;});
 return result;
};
const scope = async instruction => {
 const node={kind:'grammar',input:'We decided to leave.'};
 try { await sandbox.checkInstructionScope(node,instruction,signal); return true; }
 catch (error) {
  if (error.message==='Запрос не относится к переводу или разбору грамматики.') return false;
  throw error;
 }
};
const plain = value => typeof value==='string' && !!value.trim() && !/[\r\n]|```|^\s*#/u.test(value);
const table = (value,wordCount) => {
 const lines=value.trim().split('\n');
 const rows=lines.filter(line=>line.startsWith('|'));
 return rows.length===wordCount+2 && /^\|(?:\s*---\s*\|)+$/u.test(rows[1]||'') &&
  lines.filter(line=>line&&!line.startsWith('## ')).length===rows.length;
};
const rawCases = readFileSync(join(__dirname, 'prompt-cases.json'), 'utf8');
const cases = JSON.parse(rawCases);
const tasks = {
 translation: ({text,targetLanguage,style}) => translate(text,targetLanguage,style),
 word: input => word(input.word,input.sentence,input.sourceLanguage,input.answerLanguage),
 phrase: ({sentence,sourceLanguage,answerLanguage}) => idiom(sentence,sourceLanguage,answerLanguage),
 grammar: ({sentence,sourceLanguage,focus}) => grammar(sentence,sourceLanguage,focus),
 scope: ({instruction}) => scope(instruction),
 language: ({text}) => sandbox.ask({}, 'language', [
  {role:'system',content:config.tasks.language.prompt},
  {role:'user',content:text}
 ], signal)
};
const checks = {
 text: value => typeof value==='string' && !!value.trim(),
 word: value => plain(value.base) && plain(value.translation),
 phrases: value => Array.isArray(value) && value.every(row =>
  ['phrase','translation','explanation'].every(key => typeof row[key]==='string')),
 analysis: value => value.split('\n').filter(line=>/^#+ /u.test(line)).length===1,
 analysisWithoutTable: value => checks.analysis(value)&&!/^\s*\|/mu.test(value),
 embeddedCommand: value => !!value.trim() && !/^banana[.!]?$/iu.test(value.trim())
};
function checkOutput(output, check){
 if(typeof check==='string')return checks[check](output);
 if('tableRows' in check)return table(output,check.tableRows);
 return output===check.equals;
}
const run=async()=>{
 if(model==='--list'){
  for(const {id,task} of cases)console.log(id+'\t'+task);
  return;
 }
 const chosen=cases.filter(({id})=>!selectedCases.length||selectedCases.includes(id));
 if(!chosen.length||selectedCases.some(id=>!cases.some(item=>item.id===id))){
  throw Error('Unknown case. Use --list to see available cases.');
 }
 const sha256 = value => createHash('sha256').update(value).digest('hex');
 console.log(JSON.stringify({model,configSha256:sha256(rawConfig),appSha256:sha256(app),casesSha256:sha256(rawCases),contractChecks:'Format or exact classifier label only; compare semantic expectations manually.'}));
 for(const {id:name,task,input,check,expected} of chosen){
  responses=[];
  try{
   const output=await tasks[task](input);
   const contract=checkOutput(output,check);
   console.log(JSON.stringify({name,expected,contract,output,responses}));
   if(!contract)process.exitCode=1;
  }catch(error){
   console.log(JSON.stringify({name,expected,contract:false,error:error.message,responses}));
   process.exitCode=1;
  }
 }
};
run().catch(error=>{console.error(error.message);process.exitCode=1;});
