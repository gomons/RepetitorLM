const $=id=>document.getElementById(id);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('repetitor.'+k))??d}catch{return d}};
const save=(k,v)=>localStorage.setItem('repetitor.'+k,JSON.stringify(v));
let sourceContentCollapsed=load('sourceContentCollapsed',false);
let config,roots=[],root=null,uiLanguage=load('uiLanguage','Russian');
const labels={
English:['Model','App language','Original','Translation','Vocabulary','Translate','Explain words','Thinking','Stop','Copy','Delete','History','Close','Clear all','Auto-detect','Word','Base form','Translation','Explanation','Working…','Stopped','Delete all history?','Type or paste your text…','Source'],
Russian:['Модель','Язык приложения','Оригинал','Перевод','Словарь','Перевод','Слова','Рассуждение','Стоп','Копировать','Удалить','История','Закрыть','Очистить всё','Авто','Слово','Начальная форма','Перевод','Пояснение','Обработка…','Остановлено','Удалить всю историю?','Введите или вставьте текст…','Исходная фраза'],
Polish:['Model','Język aplikacji','Oryginał','Tłumaczenie','Słownictwo','Przetłumacz','Wyjaśnij słowa','Rozumowanie','Zatrzymaj','Kopiuj','Usuń','Historia','Zamknij','Usuń wszystko','Wykryj język','Słowo','Forma podstawowa','Tłumaczenie','Wyjaśnienie','Przetwarzanie…','Zatrzymano','Usunąć całą historię?','Wpisz lub wklej tekst…','Tekst źródłowy']};
const t=i=>(labels[uiLanguage]||labels.English)[i];
const languages=['English','Russian','Polish','German','French','Spanish','Ukrainian','Belarusian','Italian','Portuguese','Chinese','Japanese'];
const languageLocales={English:'en',Russian:'ru',Polish:'pl',German:'de',French:'fr',Spanish:'es',Ukrainian:'uk',Belarusian:'be',Italian:'it',Portuguese:'pt',Chinese:'zh',Japanese:'ja'};
const nativeLanguageNames={English:'English',Russian:'Русский',Polish:'Polski',German:'Deutsch',French:'Français',Spanish:'Español',Ukrainian:'Українська',Belarusian:'Беларуская',Italian:'Italiano',Portuguese:'Português',Chinese:'中文',Japanese:'日本語'};
const extraLabels={
German:'Modell|Oberflächensprache|Original|Übersetzung|Wortschatz|Übersetzen|Wörter|Denken|Stopp|Kopieren|Löschen|Verlauf|Schließen|Alles löschen|Auto|Wort|Grundform|Übersetzung|Erklärung|Verarbeitung…|Gestoppt|Verlauf löschen?|Text eingeben oder einfügen…|Ausgangstext',
French:'Modèle|Langue de l’interface|Original|Traduction|Vocabulaire|Traduire|Mots|Réflexion|Arrêter|Copier|Supprimer|Historique|Fermer|Tout effacer|Auto|Mot|Forme de base|Traduction|Explication|Traitement…|Arrêté|Effacer l’historique ?|Saisissez ou collez votre texte…|Texte source',
Spanish:'Modelo|Idioma de la interfaz|Original|Traducción|Vocabulario|Traducir|Palabras|Razonamiento|Detener|Copiar|Eliminar|Historial|Cerrar|Borrar todo|Auto|Palabra|Forma base|Traducción|Explicación|Procesando…|Detenido|¿Borrar el historial?|Escribe o pega el texto…|Texto original',
Ukrainian:'Модель|Мова інтерфейсу|Оригінал|Переклад|Словник|Переклад|Слова|Міркування|Стоп|Копіювати|Видалити|Історія|Закрити|Очистити все|Авто|Слово|Початкова форма|Переклад|Пояснення|Обробка…|Зупинено|Видалити історію?|Введіть або вставте текст…|Початковий текст',
Belarusian:'Мадэль|Мова праграмы|Арыгінал|Пераклад|Слоўнік|Пераклад|Словы|Разважанне|Стоп|Капіяваць|Выдаліць|Гісторыя|Закрыць|Ачысціць усё|Аўта|Слова|Пачатковая форма|Пераклад|Тлумачэнне|Апрацоўка…|Спынена|Выдаліць гісторыю?|Увядзіце або ўстаўце тэкст…|Зыходны тэкст',
Italian:'Modello|Lingua dell’interfaccia|Originale|Traduzione|Vocabolario|Traduci|Parole|Ragionamento|Interrompi|Copia|Elimina|Cronologia|Chiudi|Cancella tutto|Auto|Parola|Forma base|Traduzione|Spiegazione|Elaborazione…|Interrotto|Eliminare la cronologia?|Scrivi o incolla il testo…|Testo originale',
Portuguese:'Modelo|Idioma da interface|Original|Tradução|Vocabulário|Traduzir|Palavras|Raciocínio|Parar|Copiar|Eliminar|Histórico|Fechar|Limpar tudo|Auto|Palavra|Forma base|Tradução|Explicação|A processar…|Parado|Eliminar o histórico?|Escreva ou cole o texto…|Texto original',
Chinese:'模型|界面语言|原文|翻译|词汇|翻译|词语|思考|停止|复制|删除|历史|关闭|全部清除|自动|词语|基本形式|翻译|解释|处理中…|已停止|删除所有历史？|输入或粘贴文本…|原文',
Japanese:'モデル|表示言語|原文|翻訳|語彙|翻訳|単語|思考|停止|コピー|削除|履歴|閉じる|すべて削除|自動|単語|基本形|翻訳|説明|処理中…|停止しました|履歴を削除しますか？|テキストを入力または貼り付け…|原文'
};
for(const [language,text] of Object.entries(extraLabels))labels[language]=text.split('|');
const extraVocabulary={German:['Wortschatz des Textes','Satz','Sätze','Wörter','Einzigartige Wörter'],French:['Vocabulaire du texte','Phrase','Phrases','Mots','Mots uniques'],Spanish:['Vocabulario del texto','Oración','Oraciones','Palabras','Palabras únicas'],Ukrainian:['Слова тексту','Речення','Речення','Слів','Унікальних слів'],Belarusian:['Словы тэксту','Сказ','Сказы','Слоў','Унікальных слоў'],Italian:['Vocabolario del testo','Frase','Frasi','Parole','Parole uniche'],Portuguese:['Vocabulário do texto','Frase','Frases','Palavras','Palavras únicas'],Chinese:['文本词汇','句子','句子','词数','不同词数'],Japanese:['文章の語彙','文','文数','単語数','異なる単語数']};
const extraGrammar={German:'Grammatik',French:'Grammaire',Spanish:'Gramática',Ukrainian:'Граматика',Belarusian:'Граматыка',Italian:'Grammatica',Portuguese:'Gramática',Chinese:'语法',Japanese:'文法'};
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function button(text,fn){const n=el('button','action-button',text);n.onclick=fn;return n}
function iconButton(label, path, fn) {
  const n = button('', fn);
  n.className = 'icon-button';
  n.title = label;
  n.setAttribute('aria-label', label);
  n.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  return n;
}
const actionIcons={
 translation:'<path d="M3 5h12M9 3v2M5 5c1 5 4 8 9 10M13 5c-1 5-4 8-9 10M14 21l4-10 4 10M16 17h4"/>',
 grammar:'<rect x="8" y="3" width="8" height="5" rx="1"/><path d="M12 8v5M5 13h14M5 13v3M19 13v3"/><rect x="2" y="16" width="6" height="5" rx="1"/><rect x="16" y="16" width="6" height="5" rx="1"/>',
 vocabulary:'<path d="M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1ZM12 5v15M5 8h4M5 11h4M15 8h4M15 11h4"/>'
};
function setActionIcon(n,kind){
 const label=kind==='translation'?t(5):kind==='grammar'?grammarLabel():t(6);
 n.dataset.action=kind;n.title=label;n.setAttribute('aria-label',label);
 n.classList.add('action-button','action-icon','action-'+kind);
 n.innerHTML=`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${actionIcons[kind]}</svg>`;
 return n;
}
function actionButton(kind,fn){return setActionIcon(button('',fn),kind);}
function actionUsed(n,kind){if(kind==='vocabulary'&&n?.kind==='sentence')return ['vocabulary','phrases'].every(type=>n.children.some(child=>child.kind===type));return !!n?.children?.some(child=>child.kind===kind||child.kind===kind+'-group');}
function updateSourceActions(){
 $('translate').disabled=!config||!$('source').value.trim();
}
function languageSelect(value){const n=el('select');for(const l of languages)n.add(new Option(l,l));n.value=value;return n}
function saveWorkspace(){
 try{
  save('workspace',{source:$('source').value,instruction:$('translationInstruction').value,tree:root,targetLanguage:$('targetLanguage').value,focusedBranchId});
 }catch(error){console.warn('Could not save the RepetitorLM workspace',error);}
}
function restoreWorkspace(){
 const workspace=load('workspace',null);
 if(!workspace||typeof workspace.source!=='string')return;
 $('source').value=workspace.source;
 $('translationInstruction').value=workspace.instruction||'';
 $('targetLanguage').value=workspace.targetLanguage||uiLanguage;
 if(!Array.isArray(workspace.tree?.children))return;
 if(root)disposeTree(root);
 root=workspace.tree;
 roots=[root];
 restoreInterruptedResults(root);
 focusedBranchId=null;
}
function restoreInterruptedResults(node){
 if(node.resultState==='pending'){
  node.resultState='interrupted';
  node.text='';
 }
 for(const child of node.children||[])restoreInterruptedResults(child);
}
function remember(){saveWorkspace();}
function resetChildren(n){for(const child of n.children||[])disposeTree(child);n.children=[];}
const runtime=new Map();
function cancel(n){runtime.get(n.id)?.controller?.abort()}
function cancelTree(n){cancel(n);for(const child of n.children||[])cancelTree(child)}
function disposeTree(n){
 const state=runtime.get(n.id);
 runtime.delete(n.id);
 state?.controller?.abort();
 for(const child of n.children||[])disposeTree(child);
}
const detectedLanguages=new Map();
let languageTimer,languageJob;
function paintSourceLanguage(){
 const text=$('source').value.trim();
 $('detectedLanguage').textContent=detectedLanguages.get(text)||
  (root?.text===text?root.detectedLanguage:'')||'';
}
async function identifyLanguage(text,signal){
 const answer=await ask({},'language',[
  {role:'system',content:config.tasks.language.prompt},
  {role:'user',content:text}
 ],signal);
 if(signal.aborted)throw new DOMException('Aborted','AbortError');
 const value=answer.trim();
 if(!value)throw Error('Language detection returned no language');
 return value;
}
function requestLanguage(text){
 const known=detectedLanguages.get(text)||(root?.text===text?root.detectedLanguage:null);
 if(known)return Promise.resolve(known);
 if(languageJob?.text===text)return languageJob.promise;
 const controller=new AbortController();
 const job={text,controller};
 job.promise=identifyLanguage(text,controller.signal).then(value=>{
  detectedLanguages.set(text,value);
  if(root?.text===text){root.detectedLanguage=value;root.language=value;remember();}
  paintSourceLanguage();return value;
 }).finally(()=>{if(languageJob===job)languageJob=null;});
 languageJob=job;return job.promise;
}
function scheduleLanguage(){
 clearTimeout(languageTimer);
 const text=$('source').value.trim();
 if(languageJob?.text!==text)languageJob?.controller.abort();
 paintSourceLanguage();
 if(!text||!config)return;
 languageTimer=setTimeout(()=>requestLanguage(text).catch(()=>{}),700);
}
async function detectInputLanguage(n,signal){
 const owner=roots.find(r=>r.text===n.input);
 if(n.kind==='grammar'){
  const language=await identifyLanguage(n.input,signal);
  if(/^unknown[.!]?$/i.test(language))throw Error(({Russian:'Не удалось определить язык предложения.',English:'Could not identify the sentence language.',Polish:'Nie udało się rozpoznać języka zdania.'})[labels[uiLanguage]&&['Russian','English','Polish'].includes(uiLanguage)?uiLanguage:'English']);
  n.inputLanguage=language;
  return;
 }
 if(!owner && n.inputLanguage && n.inputLanguage!=='auto')return;
 clearTimeout(languageTimer);
 const value=await requestLanguage(n.input);
 if(signal.aborted)throw new DOMException('Aborted','AbortError');
 n.inputLanguage=value;
 if(owner?.text===n.input){owner.detectedLanguage=value;owner.language=value;paintSourceLanguage();}
 if(n.kind==='vocabulary')n.language=value;
}
function snapshot(){
 const text=$('source').value.trim();if(!text)return null;
 if(!root)root={id:crypto.randomUUID(),kind:'source',text,language:'auto',children:[]};
 if(root.text!==text){
  root.text=text;
  root.detectedLanguage=detectedLanguages.get(text);
  root.language=root.detectedLanguage||'auto';
 }
 roots=[root];remember();return root;
}
function sentences(text){
 return [...new Intl.Segmenter(undefined,{granularity:'sentence'}).segment(text)]
  .map(part=>part.segment.trim()).filter(Boolean);
}
function actionKey(n){
 return JSON.stringify([n.input,n.context,n.kind,n.kind==='grammar'?null:n.language,n.kind==='translation'||n.kind==='grammar'?null:n.explanationLanguage,config.defaults,config.tasks,n.revision||null,n.instruction||'',n.selectedWord||'']);
}
function changeActionLanguage(node,field,value){
 if(node[field]===value)return;
 cancelTree(node);
 node[field]=value;
 node.text='';node.cacheKey=actionKey(node);run(node);
}
function createBranch(parent,kind,input=parent.text,details={}){
 const n={id:crypto.randomUUID(),kind,text:'',source:parent.kind==='source'?parent.text:parent.source,sourceLanguage:parent.kind==='source'?parent.language:parent.sourceLanguage,context:parent.context||parent.text,input,inputLanguage:parent.kind==='grammar'?parent.inputLanguage:parent.language,language:kind==='translation'?$('targetLanguage').value:parent.kind==='grammar'?parent.inputLanguage:parent.language,explanationLanguage:uiLanguage,children:[]};
 Object.assign(n,details);
 if(kind==='translation')n.instruction=$('translationInstruction').value.trim();
 n.cacheKey=actionKey(n);
 const existing=kind==='grammar'?null:parent.children.find(child=>child.cacheKey===n.cacheKey);
 if(existing){existing.collapsed=false;if(kind==='translation'){parent.children=parent.children.filter(child=>child!==existing);parent.children.unshift(existing);}renderTree();remember();if(!runtime.get(existing.id)?.busy&&(!existing.text.trim()||runtime.get(existing.id)?.error||['pending','failed','interrupted'].includes(existing.resultState)))run(existing);return existing;}
 parent.children[parent.kind.endsWith('-group')?'push':'unshift'](n);renderTree();run(n);return n;
}
function lexicalLabels(){
 const names={English:['Words','Phrases','Phrase','No multiword expressions found.'],Russian:['Слова','Словосочетания','Выражение','Устойчивые словосочетания не найдены.'],Polish:['Słowa','Zwroty','Zwrot','Nie znaleziono stałych zwrotów.'],Belarusian:['Словы','Словазлучэнні','Выраз','Устойлівыя словазлучэнні не знойдзены.'],German:['Wörter','Wendungen','Wendung','Keine festen Wendungen gefunden.'],French:['Mots','Expressions','Expression','Aucune expression figée trouvée.'],Spanish:['Palabras','Expresiones','Expresión','No se encontraron expresiones fijas.'],Ukrainian:['Слова','Словосполучення','Вираз','Сталих словосполучень не знайдено.'],Italian:['Parole','Espressioni','Espressione','Nessuna espressione fissa trovata.'],Portuguese:['Palavras','Expressões','Expressão','Nenhuma expressão fixa encontrada.'],Chinese:['单词','短语','短语','未找到固定短语。'],Japanese:['単語','慣用表現','表現','慣用表現が見つかりませんでした。']};
 return names[uiLanguage]||names.English;
}
function openVocabulary(parent){
 // Keep the word and phrase results independent, including refresh and errors.
 for(const kind of ['phrases','vocabulary']){
  const existing=parent.children.find(child=>child.kind===kind);
  if(existing){existing.collapsed=false;continue;}
  createBranch(parent,kind);
 }
 renderTree();remember();
}
function vocabularyLabels(){if(extraVocabulary[uiLanguage])return extraVocabulary[uiLanguage];return ({Russian:['Слова текста','Предложение','Предложения','Слов','Уникальных слов'],English:['Text vocabulary','Sentence','Sentences','Words','Unique words'],Polish:['Słownictwo tekstu','Zdanie','Zdania','Słowa','Unikalne słowa']})[labels[uiLanguage]&&['Russian','English','Polish'].includes(uiLanguage)?uiLanguage:'English'];}
function wordStats(text){
 const labels=vocabularyLabels();
 const count=[...new Intl.Segmenter(undefined,{granularity:'word'}).segment(text)].filter(p=>p.isWordLike&&/\p{L}/u.test(p.segment)).length;
 return [[labels[3],count],[labels[4],translationWords(text).length]];
}
function appendStats(summary,stats){
 for(const [label,value] of stats)summary.append(el('span','',label+': '+value));
}
function grammarLabel(){if(extraGrammar[uiLanguage])return extraGrammar[uiLanguage];return ({Russian:'Грамматика',English:'Grammar',Polish:'Gramatyka'})[labels[uiLanguage]&&['Russian','English','Polish'].includes(uiLanguage)?uiLanguage:'English'];}
let focusedBranchId=null;
function branchPath(trees,id){
 if(id===null)return null;
 for(const node of trees){
  if(node.id===id)return [node.id];
  const path=branchPath(node.children,id);
  if(path)return [node.id,...path];
 }
 return null;
}
function branchFocusButton(n){
 const label=({Russian:'Показать только цепочку',English:'Show only this path',Polish:'Pokaż tylko tę ścieżkę'})[labels[uiLanguage]&&['Russian','English','Polish'].includes(uiLanguage)?uiLanguage:'English'];
 const id='branch-focus-'+n.id;
 const control=iconButton(label,'<path d="M6 5v14M6 8h6m-6 8h12"/><circle cx="15" cy="8" r="2"/><circle cx="20" cy="16" r="2"/>',()=>{
  focusedBranchId=focusedBranchId===n.id?null:n.id;
  renderTree();
  saveWorkspace();
  document.getElementById(id)?.focus();
 });
 control.id=id;
 control.classList.add('branch-focus');
 control.setAttribute('aria-pressed',String(focusedBranchId===n.id));
 return control;
}
function regenerateButton(n){
 const names={Russian:'Перегенерировать',English:'Regenerate',Polish:'Wygeneruj ponownie',German:'Neu generieren',French:'Régénérer',Spanish:'Regenerar',Ukrainian:'Згенерувати знову',Belarusian:'Згенераваць нанова',Italian:'Rigenera',Portuguese:'Gerar novamente',Chinese:'重新生成',Japanese:'再生成'};
 const control=iconButton(names[uiLanguage]||names.English,'<path d="M20 7v5h-5M4 17v-5h5M6.1 7a7 7 0 0 1 11.6-1L20 9M4 15l2.3 3A7 7 0 0 0 17.9 17"/>',()=>regenerateBranch(n));
 control.classList.add('branch-regenerate');return control;
}
async function regenerateBranch(n){
 n.collapsed=false;
 if(n.kind==='vocabulary-group'||n.kind==='grammar-group'){
  await Promise.all([...n.children].map(child=>run(child)));
 }else await run(n,true);
}
function bindHeaderCollapse(head,collapse){
 head.classList.add('collapsible-heading');
 head.addEventListener('click',event=>{
  if(event.target.closest('button,select,input,label,a'))return;
  collapse.click();
 });
}
function renderVocabularyGroup(parent,n,container,path){
 const labels=vocabularyLabels(),wrap=el('div','tree-node'),section=el('section','panel branch-panel branch-'+(n.kind==='grammar-group'?'grammar':'vocabulary')),head=el('div','panel-heading');
 const children=el('div','tree-children'),summary=el('div','vocabulary-summary');
 const stats=[[labels[2],sentences(n.text).length]];
 if(n.kind!=='grammar-group')stats.push(...wordStats(n.text));
 appendStats(summary,stats);
 head.append(el('h2','',n.kind==='grammar-group'?grammarLabel():labels[0]));
 if(n.kind==='vocabulary-group'){
  n.explanationLanguage=n.explanationLanguage||n.children[0]?.explanationLanguage||uiLanguage;
  const select=languageSelect(n.explanationLanguage);
  select.setAttribute('aria-label',t(17));
  select.onchange=()=>{
   n.explanationLanguage=select.value;
   n.cacheKey=JSON.stringify([n.kind,n.text,n.explanationLanguage,config.defaults,config.tasks]);
   for(const child of [...n.children])changeActionLanguage(child,'explanationLanguage',n.explanationLanguage);
   remember();
  };
  head.append(select);
 }

 const remove=iconButton(t(10),'<path d="m6 6 12 12M18 6 6 18"/>',()=>{removeBranch(parent,n);});remove.classList.add('branch-delete');head.append(regenerateButton(n),remove);
 const collapse=iconButton('', '<path d="m9 5 7 7-7 7"/>',()=>{n.collapsed=!n.collapsed;sync();remember();});collapse.classList.add('branch-collapse');collapse.hidden=!!path;bindHeaderCollapse(head,collapse);
 function sync(){summary.hidden=children.hidden=!!n.collapsed;collapse.setAttribute('aria-expanded',String(!n.collapsed));collapse.title=uiLanguage==='Russian'?(n.collapsed?'Развернуть':'Свернуть'):(n.collapsed?'Expand':'Collapse');collapse.setAttribute('aria-label',collapse.title);collapse.classList.toggle('is-expanded',!n.collapsed);}
 section.append(head,summary);wrap.append(collapse,section,children);container.append(wrap);sync();
 for(const child of n.children)renderBranch(n,child,children,path);
}
function removeBranch(parent,n){
 disposeTree(n);
 parent.children=parent.children.filter(child=>child!==n);
 function prune(node){
  for(const child of node.children)prune(child);
  node.children=node.children.filter(child=>{
   const empty=(child.kind==='vocabulary-group'||child.kind==='grammar-group')&&!child.children.length;
   if(empty)disposeTree(child);
   return !empty;
  });
 }
 for(const tree of roots)prune(tree);
 renderTree();remember();
}
let explanationSyncQueued=false;
function scheduleExplanationSync(){
 if(!config||explanationSyncQueued)return;
 explanationSyncQueued=true;
 queueMicrotask(()=>{
  explanationSyncQueued=false;
  const stale=[];
  function visit(node){
   if(['vocabulary','phrases'].includes(node.kind)&&node.explanationLanguage!==uiLanguage)stale.push(node);
   for(const child of node.children||[])visit(child);
  }
  for(const tree of roots)visit(tree);
  for(const node of stale)changeActionLanguage(node,'explanationLanguage',uiLanguage);
 });
}
function renderTree(){
 const active=document.activeElement;
 const grammarForm=active?.matches('.grammar-refinement input')?active.form:null;
 const caret=grammarForm?{
  id:grammarForm.dataset.translationId,start:active.selectionStart,
  end:active.selectionEnd,direction:active.selectionDirection
 }:null;
 scheduleExplanationSync();
 syncSourceCollapse();
 updateSourceActions();
 paintSourceLanguage();
 const ids=branchPath(roots,focusedBranchId);
 if(!ids)focusedBranchId=null;
 const path=ids?new Set(ids):null;
 $('branches').classList.toggle('focused-chain',!!path);
 $('branches').replaceChildren();
 for(const r of roots){
  if(path&&!path.has(r.id))continue;
  const wrap=el('div','root-tree'),children=el('div','tree-children');
  wrap.append(children);$('branches').append(wrap);
  for(const n of r.children)renderBranch(r,n,children,path);
 }
 if(caret){
  const form=[...$('branches').querySelectorAll('.grammar-refinement')]
   .find(candidate=>candidate.dataset.translationId===caret.id);
  const input=form?.querySelector('input');
  if(input?.getClientRects().length){
   input.focus({preventScroll:true});
   input.setSelectionRange(caret.start,caret.end,caret.direction);
  }
 }
}
function refinementLabels(){
 return ({Russian:['Уточнить перевод','Стиль','Применить'],Belarusian:['Удакладніць пераклад','Стыль','Ужыць'],Polish:['Doprecyzuj tłumaczenie','Styl','Zastosuj']})[uiLanguage]||['Refine translation','Style','Apply'];
}
// Sentence cards are derived locally; analysis is requested only from their actions.
function grammarComposer(translation){
 const form=el('form','translation-refinement grammar-refinement');
 form.dataset.translationId=translation.id;
 const input=el('input');
 const label=({Russian:'Аспект грамматики',Polish:'Aspekt gramatyki'})[uiLanguage]||'Grammar focus';
 input.placeholder=label;
 input.setAttribute('aria-label',label);
 input.value=translation.grammarDraft??translation.children.find(child=>child.kind==='grammar')?.instruction??'';
 input.addEventListener('input',()=>{
  translation.grammarDraft=input.value;
  saveWorkspace();
 });
 const submit=actionButton('grammar');
 submit.type='submit';
 submit.classList.add('refinement-submit');
 form.append(input,submit);
 form.onsubmit=event=>{
  event.preventDefault();
  if(submit.disabled||!translation.text.trim())return;
  const instruction=input.value.trim();
  if(translation.children.some(child=>child.kind==='grammar'&&runtime.get(child.id)?.busy))return;
  createBranch(translation,'grammar',translation.text,{instruction});
 };
 return {form,submit};
}
function renderBranch(parent,n,container,path){
 if(path&&!path.has(n.id))return;
 if(n.kind==='translation'){
  n.children=n.children.filter(child=>{
   if(child.kind!=='sentence')return true;
   disposeTree(child);
   return false;
  });
 }
 if(n.kind==='vocabulary-group'||n.kind==='grammar-group'){renderVocabularyGroup(parent,n,container,path);return;}
 const wrap=el('div','tree-node'),section=el('section','panel branch-panel branch-'+n.kind+(n.kind==='phrases'?' branch-vocabulary':'')),head=el('div','panel-heading');head.append(el('h2','',n.kind==='source'?t(2):n.kind==='translation'?t(3)+':':n.kind==='grammar'?grammarLabel()+(n.instruction?':':''):n.kind==='vocabulary'?lexicalLabels()[0]:n.kind==='phrases'?lexicalLabels()[1]:n.sentenceNumbers?(vocabularyLabels()[n.sentenceNumbers.length>1?2:1]+' '+n.sentenceNumbers.join(', ')):t(4)));const status=el('span','branch-status'),content=el('div',!['vocabulary','phrases'].includes(n.kind)?'output translation-body':'vocabulary-text'),actions=el('div','actions');const stop=iconButton(t(8),'<rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor"/>',()=>cancel(n));stop.classList.add('stop-action');const remove=iconButton(t(10),'<path d="m6 6 12 12M18 6 6 18"/>',()=>{removeBranch(parent,n)});remove.classList.add('branch-delete');head.append(regenerateButton(n),remove);actions.append(iconButton(t(9),'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',()=>navigator.clipboard.writeText(n.text)));let explain,grammar;if(n.kind==='source'||n.kind==='sentence'){if(n.kind==='source'){const translate=actionButton('translation',()=>createBranch(n,'translation'));actions.append(translate);}explain=actionButton('vocabulary',()=>openVocabulary(n));explain.classList.add('action-vocabulary');grammar=actionButton('grammar',()=>createBranch(n,'grammar'));grammar.classList.add('action-grammar');actions.append(grammar,explain);}if(n.kind==='translation'&&roots.includes(parent))wrap.classList.add('root-translation');if(n.kind==='sentence')wrap.classList.add('sentence-node');if(parent.kind==='sentence')wrap.classList.add('sentence-analysis');section.append(head);const sentenceContext=parent.kind!=='sentence'&&parent.kind!=='translation'&&n.kind==='vocabulary'?el('blockquote','branch-context sentence-context'):null;if(sentenceContext){const sentenceText=el('div','sentence-text');sentenceText.innerHTML=safeMarkdown(n.input,true);sentenceContext.append(sentenceText);if(n.kind==='grammar'){const words=actionButton('vocabulary',()=>createBranch(n,'vocabulary',n.input));actions.append(words);}section.append(sentenceContext);}
 const sentenceStats=n.kind==='vocabulary'&&n.sentenceNumbers?.length?el('div','vocabulary-summary'):null;
 if(sentenceStats){appendStats(sentenceStats,wordStats(n.input));section.append(sentenceStats);}
 const heading=head.querySelector('h2');
 const headingValue=n.kind==='translation'?n.language:n.kind==='grammar'?n.instruction:null;
 if(headingValue){
  heading.classList.add('result-heading');
  heading.append(' ',el('span','result-heading-value',headingValue));
  heading.title=heading.textContent;
 }
 if(n.kind==='translation'&&n.instruction){
  const label=({Russian:'Стиль',Belarusian:'Стыль',Polish:'Styl'})[uiLanguage]||'Style';
  const note=el('div','translation-style');
  note.append(el('span','translation-style-label',label+':'),' ',
   el('span','translation-style-value',n.instruction));
  note.title=n.instruction;
  head.insertBefore(note,head.querySelector('.branch-regenerate'));
 }
 const resultMeta=['translation','grammar'].includes(n.kind)?el('div','result-meta'):null;
 if(resultMeta&&Number.isFinite(n.completedAt)){
  const date=new Date(n.completedAt);
  const timestamp=el('time','translation-time',new Intl.DateTimeFormat(document.documentElement.lang||undefined,{
   dateStyle:'medium',timeStyle:'short'
  }).format(date));
  timestamp.dateTime=date.toISOString();
  resultMeta.append(timestamp);
 }
 if(resultMeta?.childElementCount)head.insertBefore(resultMeta,remove);
 if(n.kind==='translation'){
  head.querySelector('.branch-regenerate')?.remove();
  remove.classList.add('translation-close');
  head.querySelector('.branch-focus')?.remove();const composer=grammarComposer(n);grammar=composer.submit;actions.append(composer.form);section.append(content,status,actions);}else{if(n.kind==='grammar'&&parent.kind==='translation')head.querySelector('.branch-regenerate')?.remove();if(n.kind==='sentence'){head.querySelector('.branch-focus')?.remove();head.querySelector('.branch-regenerate')?.remove();remove.remove();}section.append(content,status,actions);}wrap.append(section);
 actions.append(stop);
 const children=el('div','tree-children');wrap.append(children);const contentToggle=iconButton('', '<path d="m9 5 7 7-7 7"/>',()=>{n.collapsed=!n.collapsed;syncCollapse();remember();});
 contentToggle.classList.add('content-collapse');head.insertBefore(contentToggle,head.firstChild);bindHeaderCollapse(head,contentToggle);
 function syncCollapse(){
  const collapsed=!!n.collapsed;
  if(sentenceContext)sentenceContext.hidden=collapsed;if(sentenceStats)sentenceStats.hidden=collapsed;
  content.hidden=status.hidden=actions.hidden=collapsed;children.hidden=false;
  const ru=uiLanguage==='Russian';
  contentToggle.title=ru?(collapsed?'Показать содержимое':'Скрыть содержимое'):(collapsed?'Show content':'Hide content');
  for(const [button,closed] of [[contentToggle,collapsed]]){
   button.setAttribute('aria-expanded',String(!closed));button.setAttribute('aria-label',button.title);button.classList.toggle('is-expanded',!closed);
  }
  section.classList.toggle('content-collapsed',collapsed);
 }
 syncCollapse();container.append(wrap);const state=runtime.get(n.id)||{};Object.assign(state,{content,status,stop,explain,grammar,actions,regenerate:head.querySelector('.branch-regenerate')});runtime.set(n.id,state);paint(n);for(const child of n.children){
  renderBranch(n,child,children,path);
  const childState=runtime.get(child.id);
  if(n.kind==='translation'&&child.kind==='grammar'&&childState)childState.grammarSubmit=grammar;

 }
}
function stripGrammarPreface(container,sentence){
 const normalize=text=>text.normalize('NFKC').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
 const labels=['Sentence analysis','Analysis','Sentence','Анализ предложения','Анализ','Предложение','Аналіз сказа','Аналіз','Сказ','Аналіз речення','Речення','Analiza zdania','Zdanie'];
 const source=normalize(sentence),names=labels.map(normalize);
 for(const node of [...container.childNodes]){
  const text=normalize(node.textContent||'');
  const redundant=!text||names.includes(text)||(source&&(text===source||names.some(name=>text===name+source)));
  if(!redundant)break;
  node.remove();
 }
}
function outlineGrammar(container,collapsedHeadings={}){
 let headingIndex=0;
 const nodes=[...container.childNodes];
 container.replaceChildren();
 const stack=[{level:0,body:container}];
 for(const node of nodes){
  const heading=node.nodeType===1&&/^H[1-6]$/.test(node.tagName);
  if(heading){
   const level=Number(node.tagName.slice(1));
   while(stack.length>1&&stack[stack.length-1].level>=level)stack.pop();
   const section=el('section','grammar-section'),body=el('div','grammar-section-body');
   const key=String(headingIndex++)+':'+node.textContent;
   const toggle=el('button','grammar-heading-toggle');toggle.type='button';
   const title=el('span');title.append(...node.childNodes);
   const arrow=el('span','grammar-heading-arrow');arrow.setAttribute('aria-hidden','true');arrow.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
   toggle.append(title,arrow);node.append(toggle);
   const sync=()=>{body.hidden=!!collapsedHeadings[key];toggle.setAttribute('aria-expanded',String(!body.hidden));};
   toggle.onclick=()=>{if(collapsedHeadings[key])delete collapsedHeadings[key];else collapsedHeadings[key]=true;sync();remember();};
   sync();
   section.append(node,body);stack[stack.length-1].body.append(section);
   stack.push({level,body});
  }else stack[stack.length-1].body.append(node);
 }
}
function renderLexicalSections(container){
 for(const table of container.querySelectorAll('table')){
  const headings=Array.from(table.querySelectorAll('thead th'),cell=>cell.textContent);
  const entries=el('div','word-entries');
  for(const row of table.querySelectorAll('tbody tr')){
   const cells=Array.from(row.cells);if(cells.length<2)continue;
   const section=el('section','word-section'),heading=el('h3','word-entry');
   heading.append(...cells[0].childNodes);section.append(heading);
   for(let index=1;index<cells.length-1;index++){
    if(!cells[index].textContent.trim())continue;
    const detail=el('div','word-detail'),label=el('span','word-detail-label');
    label.textContent=headings[index]+': ';detail.append(label,...cells[index].childNodes);section.append(detail);
   }
   const explanation=el('div','word-explanation');explanation.append(...cells.at(-1).childNodes);section.append(explanation);entries.append(section);
  }
  table.replaceWith(entries);
 }
}
function paint(n){
 const r=runtime.get(n.id);if(!r?.content)return;
 r.content.classList.toggle('same-language',!!n.sameLanguage);
 r.content.innerHTML=safeMarkdown(n.text);
 if(n.kind==='translation'){const original=el('blockquote','translation-original');original.textContent=n.input;r.content.prepend(original);}
 if(['vocabulary','phrases'].includes(n.kind))renderLexicalSections(r.content);
 if(n.kind==='translation'&&!r.busy)enableWordHover(n,r.content);
 if(['vocabulary','phrases'].includes(n.kind))for(const header of r.content.querySelectorAll('th')){const label=el('span','column-heading');label.title=header.textContent;label.append(...header.childNodes);header.append(label);}
 if(n.kind==='grammar'){
  r.content.parentElement.classList.toggle('no-result',!n.text.trim());
  r.content.parentElement.classList.toggle('is-generating',!!r.busy);
  stripGrammarPreface(r.content,n.input);
  outlineGrammar(r.content,n.collapsedHeadings||(n.collapsedHeadings={}));
  for(const table of r.content.querySelectorAll('table')){
   const wrapper=el('div','grammar-table-scroll');
   wrapper.tabIndex=0;
   wrapper.setAttribute('role','region');
   wrapper.setAttribute('aria-label',grammarLabel());
   table.replaceWith(wrapper);
   wrapper.append(table);
  }
  const examples=sentences(n.input);
  const sections=r.content.querySelectorAll(':scope > .grammar-section');
  sections.forEach((section,index)=>{
   const sentence=examples[index];
   if(!sentence)return;
   const body=section.querySelector(':scope > .grammar-section-body');
   if(body.firstElementChild?.textContent.trim()===sentence)body.firstElementChild.remove();
   body.prepend(el('blockquote','translation-original',sentence));
   if(examples.length===1&&sections.length===1)section.replaceWith(...body.childNodes);
  });
 }
 if(r.busy){
   const dots=el('span','progress-dots','...');dots.setAttribute('aria-label',t(19));
   r.content.append(dots);
 }
 r.status.textContent=r.error||(['failed','interrupted'].includes(n.resultState)?libraryText('Запрос не завершён. Запустите его снова.','The request did not finish. Run it again.'):'');r.stop.hidden=!r.busy;if(r.regenerate)r.regenerate.disabled=!!r.busy;
 if(r.grammarSubmit)r.grammarSubmit.disabled=!!r.busy;
 for(const button of r.actions.querySelectorAll('[data-action]')){
  if(n.kind==='translation'&&button===r.grammar){
   button.disabled=!!r.busy||!n.text.trim()||n.children.some(child=>child.kind==='grammar'&&runtime.get(child.id)?.busy);
   continue;
  }
  button.disabled=r.busy||!(n.kind==='grammar'?n.input:n.text)||actionUsed(n,button.dataset.action);
 }
}
const llmResponseCache=new Map(load('llmResponseCache',[]));
let cacheGeneration=0;
function formatRequestMessages(task,messages,format){
 const policy=config.formatting;
 if(!policy)return messages;
 const mode=format?'json':['translation','grammar','grammar_focused'].includes(task)?'markdown':'text';
 const instructions=[...policy.common,...policy[mode]].join(' ');
 const systemIndex=messages.findIndex(message=>message.role==='system');
 if(systemIndex<0)return [{role:'system',content:instructions},...messages];
 return messages.map((message,index)=>index===systemIndex
  ?{...message,content:message.content+'\n\n'+instructions}
  :message);
}
async function ask(n,task,messages,signal,onText=()=>{},format,validate){
 const defaults=config.defaults||{},overrides=config.tasks[task].request||{};
 const body={...defaults,...overrides,options:{...defaults.options,...overrides.options}};
 body.messages=formatRequestMessages(task,messages,format||body.format);
 if(typeof body.model!=='string'||!body.model.trim())throw Error('Set defaults.model or tasks.'+task+'.request.model in config.json');
 if(format)body.format=format;
 const key=JSON.stringify(body);
 if(signal.aborted)throw new DOMException('Aborted','AbortError');
 if(!runtime.get(n.id)?.force&&llmResponseCache.has(key)){
  const text=llmResponseCache.get(key);
  await validate?.(text);
  if(['translation','grammar','grammar_focused','grammar_words'].includes(task)&&text.trim())n.resultModel=body.model;
  onText(text);return text;
 }
 const generation=cacheGeneration;
 const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:key,signal});
 const text=await readTranslationStream(response,onText);
 if(signal.aborted)throw new DOMException('Aborted','AbortError');
 if(['translation','grammar','grammar_focused','grammar_words'].includes(task)&&text.trim())n.resultModel=body.model;
 await validate?.(text);
 if(generation!==cacheGeneration)return text;
 llmResponseCache.set(key,text);
 while(llmResponseCache.size>500)llmResponseCache.delete(llmResponseCache.keys().next().value);
 try{save('llmResponseCache',[...llmResponseCache]);}catch{}
 return text;
}
function translationMessages(n){
 if(n.revision)n={...n,instruction:n.revision.instruction,input:n.revision.text,context:''};
 return [
  {role:'system',content:config.tasks.translation.prompt.replaceAll('{{target_language}}',n.language)+(n.instruction?'\n\nRequested style (takes precedence over preserving the source tone):\n'+n.instruction+'\nMake this style evident in the resulting wording, including for same-language rewrites. Keep the source action, exact outcome, negation, timing, and whether each event was intended, decided, or completed. Do not quote or append these instructions. Return only the rewritten text in '+n.language+'.':'')},
  {role:'user',content:'Target language: '+n.language+
   (n.context&&n.context!==n.input?'\nContext only (do not translate this whole context):\n'+n.context:'')+'\n\nSource text to translate:\n'+n.input}
 ];
}
function grammarMessages(n){
 const instruction=n.instruction?.trim();
 const task=instruction?'grammar_focused':'grammar';
 const prompt=grammarOutputInstruction(n.inputLanguage)+config.tasks[task].prompt
  .replaceAll('{{text_language}}',n.inputLanguage)
  .replaceAll('{{app_language}}',n.explanationLanguage);
 const englishNotes=!instruction&&n.inputLanguage==='English'
  ? ' A regular English past-tense form does not agree in person or number. Explain emphatic do as emphasis.' : '';
 const content=instruction?JSON.stringify({sentence:n.input,grammarFocus:instruction}):n.input;
 return [{role:'system',content:prompt+englishNotes},{role:'user',content}];
}
async function checkInstructionScope(n,instruction,signal){
 const format={type:'object',properties:{allowed:{type:'boolean'}},required:['allowed']};
 const messages=[
  {role:'system',content:config.tasks.instruction_scope.prompt},
  {role:'user',content:JSON.stringify({scope:n.kind,text:n.revision?.text??n.input,instruction})}
 ];
 const verdict=JSON.parse(await ask(n,'instruction_scope',messages,signal,()=>{},format));
 if(verdict.allowed!==true){
  const labels=({
   Russian:'Запрос не относится к переводу или разбору грамматики.',
   Polish:'To polecenie nie dotyczy tłumaczenia ani analizy gramatycznej.'
  });
  throw Error(labels[uiLanguage]||'This request is outside the scope of translation and grammar analysis.');
 }
}
async function run(n,force=false){
 cancel(n);
 resetChildren(n);
 delete n.completedAt;
 delete n.translationModel;
 delete n.resultModel;
 n.text='';
 n.resultState='pending';
 const controller=new AbortController();
 const r=runtime.get(n.id)||{};
 Object.assign(r,{controller,force,busy:true,error:''});
 runtime.set(n.id,r);
 n.explanationLanguage=['vocabulary','phrases','grammar'].includes(n.kind)?uiLanguage:(n.explanationLanguage||uiLanguage);
 n.cacheKey=actionKey(n);
 const ownsRequest=()=>runtime.get(n.id)===r&&r.controller===controller;
 const active=()=>ownsRequest()&&!controller.signal.aborted;
 const publish=text=>{if(active()){n.text=text;paint(n);}};
 renderTree();
 remember();
 try{
  const instruction=(n.revision?.instruction??n.instruction)?.trim();
  if(instruction&&['translation','grammar'].includes(n.kind))await checkInstructionScope(n,instruction,controller.signal);
  if(!active())return;
  await detectInputLanguage(n,controller.signal);
  if(!active())return;
  if(n.kind==='translation'){
   publish(await ask(n,'translation',translationMessages(n),controller.signal,publish));
  }else if(n.kind==='grammar'){
   await buildGrammar(n,controller.signal,active,publish);
  }else if(n.kind==='phrases'){
   await buildPhrases(n,controller.signal,active,publish);
  }else{
   await buildWords(n,controller.signal,active,publish);
  }
  if(!active())return;
  n.resultState='complete';
  if(['translation','grammar'].includes(n.kind)&&n.text.trim())n.completedAt=Date.now();
 }catch(error){
  if(ownsRequest())r.error=error.name==='AbortError'?t(20):error.message;
 }finally{
  if(ownsRequest()){
   if(n.resultState!=='complete'){
    n.resultState=controller.signal.aborted?'interrupted':'failed';
    n.text='';
    if(controller.signal.aborted&&!r.error)r.error=t(20);
   }
   r.busy=false;
   if(n.kind==='translation'||n.kind==='grammar')renderTree();
   else paint(n);
   remember();
  }
 }
}
function translationWords(text) {
  const segments = new Intl.Segmenter(undefined, { granularity: "word" });
  const seen = new Set();
  return [...segments.segment(text)]
    .filter((part) => part.isWordLike && /\p{L}/u.test(part.segment))
    .map((part) => part.segment)
    .filter((word) => {
      const key = word.normalize("NFKC").toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}
function tableCell(text) {
  return String(text).trim().replace(/\r?\n/g, " ")
    .replace(/[\\`*_{}\[\]<>|]/g, "\\$&");
}
function markdownTableCell(text) {
  return String(text).trim().replace(/\r\n?|\n/g, " ")
    .replace(/[<>]/g, char => char === "<" ? "&lt;" : "&gt;")
    .replace(/\|/g, (pipe, index, value) => /(?:^|[^\\])(?:\\\\)*$/.test(value.slice(0,index)) ? "\\|" : pipe);
}
function formatWord(word, data, explanation = "…", formExplanation = "", formLabel = "Form", sameLanguage = false) {
  if (typeof explanation !== "string") throw Error("Invalid word explanation");
  const cells = [word, (data.base_form || "").toLowerCase() === word.toLowerCase() ? "" : data.base_form || "—", ...(sameLanguage ? [] : [data.translation])].map(tableCell);
  cells.push(markdownTableCell(explanation));
  if (formExplanation) cells[cells.length-1] += `<br><br><strong>${tableCell(formLabel)}:</strong> ${markdownTableCell(formExplanation)}`;
  return `| ${cells.join(" | ")} |`;
}
class LexicalExplanationError extends Error {}
function validateLexicalExplanation(text, translation, language){
 const normalize=value=>value.normalize('NFKC').toLowerCase().match(/\p{L}+/gu)?.join(' ')||'';
 const explanation=normalize(text);
 if(explanation.split(' ').length<2||explanation===normalize(translation))
  throw new LexicalExplanationError(libraryText('Модель не дала определения.','The model did not provide a definition.'));
 const cyrillic=(text.match(/\p{Script=Cyrillic}/gu)||[]).length;
 const latin=(text.match(/\p{Script=Latin}/gu)||[]).length;
 if((language==='Russian'&&cyrillic<=latin)||(['English','Polish'].includes(language)&&latin<=cyrillic))
  throw new LexicalExplanationError(libraryText('Модель ответила на другом языке.','The model answered in a different language.'));
}
async function askLexicalExplanation(n,task,prompt,text,signal,format,validate){
 const send=(system)=>ask(n,task,[{role:'system',content:system},{role:'user',content:text}],signal,()=>{},format,validate);
 try{return await send(prompt);}
 catch(error){
  if(!(error instanceof LexicalExplanationError))throw error;
  return send(prompt+'\n\nWrite the definition as a complete sentence in '+n.explanationLanguage+
   '. Explain what it means in your own words. A translation alone is not a definition.');
 }
}
function wordContext(n,word){
 const sentence=n.input===word?n.context?.trim()||n.input:n.input;
 return 'Word: '+word+'\nAnalyzed sentence: '+sentence;
}
async function buildWords(n,signal,active,publish){
 let language=n.inputLanguage;
 if(language==='auto'){
  language=(await ask(n,'language',[{role:'system',content:config.tasks.language.prompt},{role:'user',content:n.input}],signal)).trim();
 }
 if(!active())return;
 n.sameLanguage=language.trim().toLowerCase()===n.explanationLanguage.toLowerCase();
 const words=translationWords(n.input),items=new Array(words.length);
 const headings=n.sameLanguage?[15,16,18]:[15,16,17,18];
 const update=()=>publish('| '+headings.map(t).join(' | ')+' |\n| '+headings.map(()=>'---').join(' | ')+' |\n'+items.filter(Boolean).join('\n'));
 const prompt=task=>config.tasks[task].prompt.replaceAll('{{source_language}}',n.explanationLanguage).replaceAll('{{translation_language}}',language);
 const request=(task,text)=>ask(n,task,[{role:'system',content:prompt(task)},{role:'user',content:text}],signal);
 const formLabel=({Russian:'Форма',English:'Form',Polish:'Forma'})[n.explanationLanguage]||'Form';
 let next=0;
 const worker=async()=>{
  while(active()&&next<words.length){
   const index=next++,word=words[index],context=wordContext(n,word);
   const data={base_form:'…',translation:'…'};
   let explanation='…',formExplanation='',formTranslation='';
   const show=()=>{
    items[index]=formatWord(word,data,explanation,n.separateForm?'':formExplanation,formLabel,n.sameLanguage);
    update();
   };
   try{
    data.base_form=(await request('word_base',context)).trim();
    if(!active())return;
    show();
    const baseContext='Dictionary headword: '+data.base_form+'\n\nContext for sense selection only:\n'+context;
    if(!n.sameLanguage){
     data.translation=(await request('word_translation',baseContext)).trim();
     if(!active())return;
     show();
    }
    const equivalent=n.sameLanguage?data.base_form:data.translation;
    explanation=await askLexicalExplanation(n,'word_explanation',prompt('word_explanation'),
     baseContext+'\nAlready shown: '+equivalent,signal,undefined,
     text=>validateLexicalExplanation(text,equivalent,n.explanationLanguage));
    if(!active())return;
    show();
    if(data.base_form.normalize('NFKC').toLowerCase()!==word.normalize('NFKC').toLowerCase()){
     const formContext=context+'\nBase form: '+data.base_form;
     try{
      formExplanation=await request('word_form_explanation',formContext);
      if(!active())return;
      if(n.separateForm&&!n.sameLanguage){
       formTranslation=(await request('word_form_translation','Translate this form: '+word+'\n'+formContext)).trim();
      }
     }catch(error){
      if(!active())return;
      n.wordFailed=true;
      formExplanation=error.message;
     }
     if(!active())return;
     show();
    }
    n.wordResult={base:data.base_form,translation:n.sameLanguage?'':data.translation,definition:explanation,formExplanation,formTranslation};
   }catch(error){
    if(!active())return;
    n.wordFailed=true;
    explanation=error.message;
    show();
   }
  }
 };
 const concurrency=Math.min(words.length,Math.max(1,Math.min(8,Number(config.vocabulary_concurrency)||3)));
 await Promise.all(Array.from({length:concurrency},worker));
}
const phraseSchema={type:'object',properties:{phrases:{type:'array',items:{type:'string'}}},required:['phrases'],additionalProperties:false};
const phraseExplanationSchema={type:'object',properties:{phrase:{type:'string'},translation:{type:'string'},explanation:{type:'string'}},required:['phrase','translation','explanation'],additionalProperties:false};
function phraseTokens(text,language){
 const normalized=text.normalize('NFKC').toLocaleLowerCase().replaceAll('’',"'");
 if(['Chinese','Japanese'].includes(language))return [...new Intl.Segmenter(languageLocales[language],{granularity:'word'}).segment(normalized)].filter(part=>part.isWordLike).map(part=>part.segment);
 // Apostrophes and hyphens within a lexical word do not turn it into a phrase.
 return normalized.match(/[\p{L}\p{N}]+(?:['\-‐‑][\p{L}\p{N}]+)*/gu)||[];
}
function filterPhrases(items,sentence,language){
 if(!Array.isArray(items))throw Error('Invalid phrase response: expected a phrases array.');
 const source=phraseTokens(sentence,language),seen=new Set();
 return items.filter(phrase=>{
  if(typeof phrase!=='string')return false;
  const tokens=phraseTokens(phrase,language),key=tokens.join('\u0000');
  if(tokens.length<2||seen.has(key))return false;
  if(!source.some((_,index)=>tokens.every((token,offset)=>source[index+offset]===token)))return false;
  seen.add(key);return true;
 });
}
function formatPhrases(n){
 const headings=[lexicalLabels()[2],...(n.sameLanguage?[]:[t(17)]),t(18)];
 const rows=n.phrases.map(item=>'| '+[item.phrase,...(n.sameLanguage?[]:[item.translation]),item.explanation].map(tableCell).join(' | ')+' |');
 return '| '+headings.join(' | ')+' |\n| '+headings.map(()=>'---').join(' | ')+' |\n'+rows.join('\n');
}
async function buildPhrases(n,signal,active,publish){
 const language=n.inputLanguage||n.language;
 const prompt=task=>config.tasks[task].prompt.replaceAll('{{text_language}}',language).replaceAll('{{explanation_language}}',n.explanationLanguage);
 const context='Sentence to analyze:\n'+n.input+(n.context&&n.context!==n.input?'\nSurrounding context (extract only from the sentence above):\n'+n.context:'');
 const response=await ask(n,'phrase_extraction',[{role:'system',content:prompt('phrase_extraction')},{role:'user',content:context}],signal,()=>{},phraseSchema);
 if(!active())return;
 const candidates=filterPhrases(JSON.parse(response).phrases,n.input,language).filter(phrase=>!n.selectedWord||phraseTokens(phrase,language).includes(phraseTokens(n.selectedWord,language)[0]));
 n.sameLanguage=language.toLowerCase()===n.explanationLanguage.toLowerCase();
 n.phrases=[];
 const seen=new Set();
 for(const candidate of candidates){
  if(!active())return;
  let item;
  await askLexicalExplanation(n,'phrase_explanation',prompt('phrase_explanation'),
   'Expression to analyze:\n'+candidate+'\n\n'+context,signal,phraseExplanationSchema,answer=>{
    item=JSON.parse(answer);
    if(!item||typeof item.phrase!=='string'||typeof item.translation!=='string'||typeof item.explanation!=='string')
     throw Error('Invalid phrase explanation.');
    validateLexicalExplanation(item.explanation,item.translation,n.explanationLanguage);
   });
  if(!active())return;
  const tokens=phraseTokens(item.phrase,language),key=tokens.join('\u0000');
  if(tokens.length<2||seen.has(key))continue;
  seen.add(key);
  n.phrases.push({...item,sourcePhrase:candidate});
  publish(formatPhrases(n));
 }
 if(!n.phrases.length)publish(lexicalLabels()[3]);
}
function syncSourceCollapse(){
 const panel=$('source').closest('.panel'),head=panel.querySelector('.panel-heading');
 if(!head.querySelector('.content-collapse')){
  const contentButton=iconButton('', '<path d="m9 5 7 7-7 7"/>',()=>{sourceContentCollapsed=!sourceContentCollapsed;save('sourceContentCollapsed',sourceContentCollapsed);syncSourceCollapse();});
  contentButton.classList.add('content-collapse');head.prepend(contentButton);bindHeaderCollapse(head,contentButton);


 }
 $('source').hidden=sourceContentCollapsed;panel.querySelector('.footer').hidden=sourceContentCollapsed;
 $('branches').hidden=false;panel.classList.toggle('content-collapsed',sourceContentCollapsed);
 for(const [selector,closed,subject] of [['.content-collapse',sourceContentCollapsed,uiLanguage==='Russian'?'содержимое':'content']]){
  const button=head.querySelector(selector);button.title=(uiLanguage==='Russian'?(closed?'Показать ':'Скрыть '):(closed?'Show ':'Hide '))+subject;button.setAttribute('aria-label',button.title);button.setAttribute('aria-expanded',String(!closed));button.classList.toggle('is-expanded',!closed);
 }
 if(!sourceContentCollapsed)resizeSource();
}
function resizeSource(){$('source').style.height='0px';$('source').style.height=$('source').scrollHeight+'px'}
function sourceChanged(){
 resizeSource();scheduleLanguage();saveWorkspace();updateSourceActions();
}
$('source').oninput=sourceChanged;
window.addEventListener('resize',resizeSource);
window.addEventListener('pagehide',saveWorkspace);
$('sourceRefinement').onsubmit=event=>{
 event.preventDefault();
 if($('translate').disabled)return;
 const r=snapshot();if(!r)return;
 createBranch(r,'translation');
};
$('translationInstruction').oninput=()=>{saveWorkspace();updateSourceActions();};
$('clearSource').onclick=()=>{$('source').value='';sourceChanged();};$('copySource').onclick=()=>navigator.clipboard.writeText($('source').value);
function localize(){localizeSettings();renderSetupStatus();if($('savedWordsButton'))$('savedWordsButton').textContent=libraryText('Мои слова','My words');document.documentElement.lang=languageLocales[uiLanguage]||'en';for(const [id,key] of [['uiLabel',1],['originalTitle',2],['translate',5]])$(id).textContent=t(key);for(const [id,kind] of [['translate','translation']])setActionIcon($(id),kind);$('translationInstruction').placeholder=refinementLabels()[1];$('translationInstruction').setAttribute('aria-label',refinementLabels()[0]);
 $('source').placeholder=t(22);$('copySource').title=t(9);$('clearSource').title=t(10);paintSourceLanguage();renderTree()}
if(!languages.includes(uiLanguage))uiLanguage='English';$('uiLanguage').replaceChildren();for(const language of languages)$('uiLanguage').add(new Option(nativeLanguageNames[language],language));$('uiLanguage').value=uiLanguage;$('uiLanguage').onchange=()=>{uiLanguage=$('uiLanguage').value;save('uiLanguage',uiLanguage);localize()};
document.addEventListener('keydown',e=>{if(e.ctrlKey&&e.key==='t'){e.preventDefault();$('translate').click()}});
const targetSelect=languageSelect(uiLanguage);targetSelect.id='targetLanguage';targetSelect.setAttribute('aria-label','Translation language');targetSelect.onchange=saveWorkspace;$('sourceRefinement').insertBefore(targetSelect,$('translationInstruction'));

let hoveredWord=null;
function hideWordHint(){hoveredWord?.classList.remove('word-hovered');hoveredWord=null;}
function enableWordHover(n,content){
 const walker=document.createTreeWalker(content,NodeFilter.SHOW_TEXT),nodes=[];
 while(walker.nextNode())if(!walker.currentNode.parentElement.closest('.translation-original,button,a'))nodes.push(walker.currentNode);
 for(const node of nodes){
  const fragment=document.createDocumentFragment();
  for(const part of new Intl.Segmenter(undefined,{granularity:'word'}).segment(node.textContent)){
   if(!part.isWordLike){fragment.append(document.createTextNode(part.segment));continue;}
   const word=el('span','translation-word',part.segment);word.tabIndex=0;
   const show=()=>{

    const paragraph=word.closest('p,li,blockquote')||content;
    const before=document.createRange();before.selectNodeContents(paragraph);before.setEndBefore(word);
    const offset=before.toString().length;
    const part=[...new Intl.Segmenter(undefined,{granularity:'sentence'}).segment(paragraph.textContent)].find(part=>offset>=part.index&&offset<part.index+part.segment.length);
    const sentence=part?.segment.trim()||n.text;
    const sentenceStart=part&&part.index+part.segment.length-part.segment.trimStart().length;
    openWordPopup(n,word.textContent,sentence,sentenceStart===undefined?undefined:offset-sentenceStart);
   };
   word.setAttribute('role','button');word.addEventListener('click',show);
   word.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();show();}});
   fragment.append(word);
  }
  node.replaceWith(fragment);
 }
}
function wordContextExcerpt(sentence,word,offset){
 const tokens=[...new Intl.Segmenter(undefined,{granularity:'word'}).segment(sentence)].filter(part=>part.isWordLike);
 const selected=offset===undefined
  ?tokens.findIndex(part=>part.segment===word)
  :tokens.findIndex(part=>offset>=part.index&&offset<part.index+part.segment.length);
 if(selected<0)return sentence;
 let start=selected,end=selected;
 const boundary=/[,;:!?—]|[.]/u;
 const joins=/^(and|but|or|и|а|но|или|ale|lub|i)$/iu;
 while(start>0&&selected-start<4&&!joins.test(tokens[start-1].segment)
  &&!boundary.test(sentence.slice(tokens[start-1].index+tokens[start-1].segment.length,tokens[start].index)))start--;
 while(end+1<tokens.length&&end-selected<3&&!joins.test(tokens[end+1].segment)
  &&!boundary.test(sentence.slice(tokens[end].index+tokens[end].segment.length,tokens[end+1].index)))end++;
 return sentence.slice(tokens[start].index,tokens[end].index+tokens[end].segment.length);
}
function dictionaryContext(entry){
 return entry.context??(entry.kind!=='phrase'&&entry.sentence?wordContextExcerpt(entry.sentence,entry.word):'');
}
async function openWordPopup(parent,word,sentence,offset){
 hideWordHint();document.querySelector('.word-popup')?.close();
 const controller=new AbortController();
 const popup=el('dialog','word-popup'),head=el('div','word-popup-heading'),title=el('h2','',word);
 title.id='word-popup-title';popup.setAttribute('aria-labelledby',title.id);
 const close=iconButton(t(12),'<path d="m6 6 12 12M18 6 6 18"/>',()=>popup.close());head.append(title,close);popup.append(head);

 popup.addEventListener('close',()=>{controller.abort();popup.remove();});popup.addEventListener('click',event=>{if(event.target===popup){const r=popup.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)popup.close();}});
 document.body.append(popup);popup.showModal();
 const base={...parent,id:crypto.randomUUID(),children:[],inputLanguage:parent.language,explanationLanguage:uiLanguage,context:sentence};
 const nodeFor=kind=>({...base,kind,input:kind==='vocabulary'?word:sentence,selectedWord:word});
 const vocabulary={...nodeFor('vocabulary'),separateForm:true},phrases=nodeFor('phrases');
 const wordSection=el('section','word-popup-section');
 const wordBody=el('div','vocabulary-text');
 const phraseSection=el('section','word-popup-section word-popup-phrases');
 const phraseBody=el('div','vocabulary-text');
 wordBody.textContent=t(19);
 phraseSection.hidden=true;
 wordSection.append(wordBody);
 phraseSection.append(phraseBody);
 popup.append(wordSection,phraseSection);
 const active=()=>!controller.signal.aborted&&popup.open;
 const display=(body,text)=>{
  body.innerHTML=safeMarkdown(text);
  renderLexicalSections(body);
 };
 const context=wordContextExcerpt(sentence,word,offset);
 const entry=(kind,value,translation,definition)=>{
  const normalize=text=>text.normalize('NFKC').toLocaleLowerCase();
  const key=JSON.stringify([parent.language,base.explanationLanguage,kind,normalize(value),sentence]);
  const legacyKey=kind==='word'?JSON.stringify([parent.language,base.explanationLanguage,normalize(word),sentence]):null;
  return {key,legacyKey,word:value,translation,definition,language:parent.language,
   explanationLanguage:base.explanationLanguage,sentence,context:kind==='form'?context:'',labels:[],kind};
 };
 const addControl=(host,item,ru,en)=>{
  const row=el('div','word-entry-actions');
  const locate=()=>savedWords.findIndex(saved=>saved.key===item.key||saved.key===item.legacyKey);
  const toggle=iconButton('', '',()=>{
   const index=locate();
   if(index>=0)savedWords.splice(index,1);
   else savedWords.unshift({...item,labels:[],viewedAt:new Date().toISOString()});
   persistWords();
   sync();
  });
  toggle.type='button';
  const sync=()=>{
   const saved=savedWords[locate()];
   toggle.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="'+(saved?'M5 12h14':'M5 12h14M12 5v14')+'"/></svg>';
   toggle.title=libraryText(saved?'Удалить из словаря':'Добавить в словарь',saved?'Remove from dictionary':'Add to dictionary')+' · '+libraryText(ru,en);
   toggle.setAttribute('aria-label',toggle.title);
   toggle.setAttribute('aria-pressed',String(!!saved));
   row.replaceChildren();
   if(saved)row.append(wordLabelEditor(saved));
  };
  sync();
  toggle.classList.add('word-entry-toggle');
  host.prepend(toggle);
  host.append(row);
 };
 await Promise.all([
  (async()=>{
   try{
    await buildWords(vocabulary,controller.signal,active,text=>{
     if(!active())return;
     display(wordBody,text);
     wordBody.querySelector('.word-entry')?.remove();
    });
    if(!active())return;
    const result=vocabulary.wordResult;
    if(!result?.definition||!result.base)return;
    const details=wordBody.querySelector('.word-section');
    if(details){
     const hasBaseDetail=result.base.toLowerCase()!==word.toLowerCase();
     if(hasBaseDetail)details.querySelector('.word-detail')?.remove();
     details.prepend(el('h3','word-entry',libraryText('Слово','Word')+' · '+result.base));
    }
    addControl(wordSection,entry('word',result.base,result.translation,result.definition),'Слово','Word');
    if(result.formExplanation&&!vocabulary.wordFailed){
     const formSection=el('section','word-popup-section word-popup-form');
     const formBody=el('div','word-explanation');
     formBody.innerHTML=safeMarkdown(result.formExplanation);
     formSection.append(el('h3','word-entry',libraryText('Форма','Form')+' · '+word));
     if(result.formTranslation){
      const translation=el('div','word-detail');
      translation.append(el('span','word-detail-label',t(17)+': '),result.formTranslation);
      formSection.append(translation);
     }
     if(context.trim())formSection.append(el('blockquote','translation-original word-context-excerpt',context));
     formSection.append(formBody);
     const formEntry=entry('form',word,result.formTranslation,result.formExplanation);
     formEntry.lemma=result.base;
     addControl(formSection,formEntry,'Форма','Form');
     popup.insertBefore(formSection,phraseSection);
    }
   }catch(error){if(active())wordBody.textContent=error.message;}
  })(),
  (async()=>{
   try{
    let result='';
    await buildPhrases(phrases,controller.signal,active,text=>{result=text;});
    if(!active()||!phrases.phrases?.length)return;
    display(phraseBody,result);
    phraseSection.hidden=false;
    phraseBody.querySelectorAll('.word-section').forEach((section,index)=>{
     const item=phrases.phrases[index];
     if(!item)return;
     const label=libraryText('Словосочетание','Phrase');
     section.querySelector('.word-entry')?.prepend(label+' · ');
     addControl(section,entry('phrase',item.phrase,item.translation,item.explanation),'Словосочетание','Phrase');
    });
   }catch(error){if(active()){phraseBody.textContent=error.message;phraseSection.hidden=false;}}
  })()
 ]);
}

function wordAnalysisMode(instruction){
 const request=instruction?.trim().toLowerCase().replace(/[.!?]+$/, '').trim();
 if(!request)return null;
 const translate=/^(разбор и перевод каждого слова|разбери и переведи каждое слово|analyze and translate (each|every) word|rozbierz i przetłumacz każde słowo|analiza i tłumaczenie każdego słowa)$/u;
 const analyze=/^(разбор каждого слова|разбери каждое слово|пословный разбор|analyze (each|every) word|word-by-word analysis|przeanalizuj każde słowo|analiza każdego słowa)$/u;
 if(translate.test(request))return {translate:true};
 if(analyze.test(request))return {translate:false};
 return null;
}
function grammarWordAnnotations(text,count){
 const invalid=()=>Error('Invalid word analysis: expected one annotation per word.');
 const rows=JSON.parse(text)?.rows;
 if(!Array.isArray(rows)||rows.length!==count)throw invalid();
 const indexed=new Array(count).fill(null);
 for(const row of rows){
  if(!row||!Number.isInteger(row.index)||row.index<0||row.index>=count||
   indexed[row.index]||typeof row.role!=='string'||!row.role.trim()||
   typeof row.translation!=='string')throw invalid();
  indexed[row.index]=row;
 }
 return indexed;
}
async function buildGrammarWordTable(n,part,mode,signal){
 const segments=new Intl.Segmenter(undefined,{granularity:'word'});
 const words=[...segments.segment(part.input)].filter(item=>item.isWordLike).map(item=>item.segment);
 if(!words.length)return '';
 const properties={index:{type:'integer'},role:{type:'string'},translation:{type:'string'}};
 const items={type:'object',properties,required:Object.keys(properties),additionalProperties:false};
 const schema={type:'object',properties:{rows:{type:'array',items}},required:['rows'],additionalProperties:false};
 const prompt=grammarOutputInstruction(part.inputLanguage)+config.tasks.grammar_words.prompt.replaceAll('{{text_language}}',part.inputLanguage)
  .replaceAll('{{app_language}}',part.explanationLanguage);
 const tokens=words.map((word,index)=>({index,word}));
 const content=JSON.stringify({sentence:part.input,tokens,translate:mode.translate});
 let rows;
 await askGrammar(n,part,'grammar_words',[{role:'system',content:prompt},{role:'user',content}],signal,schema,text=>{
  rows=grammarWordAnnotations(text,words.length);
  return rows.map(row=>row.role).join('. ');
 });
 const language=part.inputLanguage;
 const heading=({Russian:['Слово','Роль','Перевод'],Polish:['Słowo','Rola','Tłumaczenie']})[language]||['Word','Role','Translation'];
 const headers=mode.translate?heading:heading.slice(0,2);
 const data=words.map((word,index)=>[word,rows[index].role,...(mode.translate?[rows[index].translation]:[])]);
 return [headers,headers.map(()=> '---'),...data].map(row=>'| '+row.map(tableCell).join(' | ')+' |').join('\n');
}

function grammarOutputInstruction(language){
 if(language==='Russian')return 'Пиши весь грамматический разбор и термины по-русски.\n\n';
 return 'Write all grammatical explanations and terms in '+language+'.\n\n';
}

class GrammarLanguageError extends Error {}
async function validateGrammarLanguage(text,language,signal){
 const prose=text.replace(/\*\*[^*]+\*\*|`[^`]+`/g,' ').trim()||text;
 const letters=prose.match(/\p{L}/gu)||[];
 if(!letters.length)return;
 const script=({Russian:/\p{Script=Cyrillic}/u,Ukrainian:/\p{Script=Cyrillic}/u,Belarusian:/\p{Script=Cyrillic}/u,
  Chinese:/\p{Script=Han}/u,Japanese:/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u,
  English:/\p{Script=Latin}/u,Polish:/\p{Script=Latin}/u,German:/\p{Script=Latin}/u,
  French:/\p{Script=Latin}/u,Spanish:/\p{Script=Latin}/u,Italian:/\p{Script=Latin}/u,Portuguese:/\p{Script=Latin}/u})[language];
 const invalid=()=>new GrammarLanguageError(libraryText('Модель дала разбор на другом языке.','The model explained the grammar in a different language.'));
 if(script&&letters.filter(letter=>script.test(letter)).length<=letters.length/2)throw invalid();
 if(language==='Russian'||letters.length<24)return;
 const detected=(await identifyLanguage(prose,signal)).replace(/[.!]+$/,'').toLowerCase();
 if(detected!=='unknown'&&detected!==language.toLowerCase())throw invalid();
}

async function askGrammar(n,part,task,messages,signal,format,prose=text=>text){
 const send=prompt=>ask(n,task,[{role:'system',content:prompt},...messages.slice(1)],signal,
  ()=>{},format,text=>validateGrammarLanguage(prose(text),part.inputLanguage,signal));
 try{return await send(messages[0].content);}
 catch(error){
  if(!(error instanceof GrammarLanguageError))throw error;
  return send(messages[0].content+'\n\n'+grammarOutputInstruction(part.inputLanguage)+
   'Double-check the language of every grammatical explanation before returning it.');
 }
}

async function buildGrammar(n,signal,active,publish){
 const results=[];
 for(const [index,sentence] of sentences(n.input).entries()){
  if(!active())return;
  const heading='## '+(({Russian:'Предложение',Polish:'Zdanie',German:'Satz',French:'Phrase',Spanish:'Oración'})[n.inputLanguage]||'Sentence')+' '+(index+1)+'\n\n';
  const part={...n,input:sentence};
  const task=part.instruction?.trim()?'grammar_focused':'grammar';
  const mode=wordAnalysisMode(part.instruction);
  const text=mode?await buildGrammarWordTable(n,part,mode,signal):
   await askGrammar(n,part,task,grammarMessages(part),signal);
  if(!active())return;
  results.push(heading+text);publish(results.join('\n\n'));
 }
}

const savedWords=load('savedWords',[]);
function libraryText(ru,en){return uiLanguage==='Russian'?ru:en;}
function persistWords(){save('savedWords',savedWords);}
function wordLabelEditor(entry,onChange=()=>{}){
 const editor=el('div','word-label-editor'),tags=el('div','word-tags'),input=el('input'),options=el('datalist');
 options.id='labels-'+crypto.randomUUID();input.type='text';input.placeholder=libraryText('+ Лейбл','+ Label');input.setAttribute('aria-label',libraryText('Добавить лейбл','Add label'));input.setAttribute('list',options.id);
 const render=()=>{tags.replaceChildren();for(const name of entry.labels){
  const tag=el('span','word-tag');tag.append(el('span','',name));
  const remove=button('×',()=>{entry.labels=entry.labels.filter(value=>value!==name);persistWords();render();onChange();});
  remove.setAttribute('aria-label',libraryText('Удалить лейбл ','Remove label ')+name);tag.append(remove);tags.append(tag);
 }
 options.replaceChildren();for(const name of [...new Set(savedWords.flatMap(word=>word.labels))].filter(name=>!entry.labels.includes(name)).sort())options.append(new Option(name,name));};
 const add=()=>{const name=input.value.trim();if(!name)return;const known=savedWords.flatMap(word=>word.labels).find(value=>value.toLocaleLowerCase()===name.toLocaleLowerCase())||name;input.value='';if(entry.labels.includes(known))return;entry.labels.push(known);persistWords();render();onChange();};
 input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();add();}else if(event.key==='Escape'&&input.value){event.preventDefault();event.stopPropagation();input.value='';}});
 const composer=el('div','word-label-composer');
 const addButton=button('+',()=>{add();input.focus();});
 addButton.type='button';
 addButton.title=libraryText('Добавить лейбл','Add label');
 addButton.setAttribute('aria-label',addButton.title);
 composer.append(input,addButton);
 editor.append(tags,composer,options);render();return editor;
}
function wordCsv(entries){
 const quote=value=>'"'+String(value??'').replace(/^[=+@\-\t\r]/,char=>"'"+char).replaceAll('"','""')+'"';
 const headers=[
  'Word','Translation','Definition','Language','Translation language','Labels',
  'Context','Entry type','Original form','Base form','Form explanation','Source sentence'
 ];
 const rows=entries.map(entry=>{
  const kind=entry.kind||'word';
  const formExplanation=kind==='form'?entry.definition:entry.formExplanation;
  return [
   entry.base||entry.word,entry.translation,entry.definition,entry.language,
   entry.explanationLanguage,(entry.labels||[]).join(', '),dictionaryContext(entry),
   kind,kind==='phrase'?'':entry.word,kind==='phrase'?'':entry.lemma||(kind==='word'?(entry.base||entry.word):''),
   formExplanation,entry.sentence
  ];
 });
 return '\uFEFF'+[headers,...rows].map(row=>row.map(quote).join(',')).join('\r\n');
}
function dictionaryEntryForm(entry,onSave,onCancel){
 const form=el('form','dictionary-editor');
 const field=(label,value,multiline=false)=>{const row=el('label'),input=el(multiline?'textarea':'input');row.append(el('span','',label),input);input.value=value||'';if(multiline)input.rows=3;form.append(row);return input;};
 const word=field(libraryText('Слово','Word'),entry.base||entry.word);
 word.required=true;
 const language=field(libraryText('Язык слова','Word language'),entry.language);
 const translation=field(libraryText('Перевод','Translation'),entry.translation);
 const context=field(libraryText('Контекст','Context'),dictionaryContext(entry),true);
 const definition=field(libraryText('Описание','Description'),entry.definition,true);
 const actions=el('div','dictionary-editor-actions');
 const submit=iconButton(libraryText('Сохранить','Save'),'<path d="m5 12 4 4L19 6"/>');
 const cancel=iconButton(libraryText('Отмена','Cancel'),'<path d="m6 6 12 12M18 6 6 18"/>',onCancel);
 submit.type='submit';
 cancel.type='button';
 actions.append(submit,cancel);
 form.append(actions);
 form.onsubmit=event=>{event.preventDefault();const value=word.value.trim();if(!value){word.setCustomValidity(libraryText('Введите слово','Enter a word'));word.reportValidity();return;}onSave({word:value,base:value,language:language.value.trim(),translation:translation.value.trim(),context:context.value.trim(),definition:definition.value.trim()});};
 word.oninput=()=>word.setCustomValidity('');
 return form;
}
function openSavedWords(){
 const dialog=el('dialog','word-popup saved-words'),head=el('div','word-popup-heading');head.append(el('h2','',libraryText('Словарь','Dictionary')),iconButton(t(12),'<path d="m6 6 12 12M18 6 6 18"/>',()=>dialog.close()));
 const selectedKeys=new Set(),selectedLabels=new Set();
 const tools=el('div','saved-word-tools'),search=el('input'),filter=el('div','label-filters'),list=el('div','saved-word-list'),count=el('span','dictionary-count');
 head.querySelector('h2').append(count);
 search.placeholder=libraryText('Поиск слова','Find a word');search.setAttribute('aria-label',search.placeholder);filter.setAttribute('aria-label',libraryText('Фильтр по лейблу','Filter by label'));
 const filtered=()=>savedWords.filter(entry=>(!selectedLabels.size||entry.labels.some(label=>selectedLabels.has(label)))&&(entry.base||entry.word).toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase()));
 const refreshLabels=()=>{const names=[...new Set(savedWords.flatMap(entry=>entry.labels))].sort();for(const name of selectedLabels)if(!names.includes(name))selectedLabels.delete(name);filter.replaceChildren();
 const all=button(libraryText('Все','All'),()=>{selectedLabels.clear();selectedKeys.clear();refreshLabels();render();filter.firstElementChild?.focus();});all.className='label-filter';all.setAttribute('aria-pressed',String(!selectedLabels.size));filter.append(all);
 for(const name of names){const chip=button(name,()=>{if(selectedLabels.has(name))selectedLabels.delete(name);else selectedLabels.add(name);selectedKeys.clear();refreshLabels();render();[...filter.children].find(item=>item.dataset.label===name)?.focus();});chip.dataset.label=name;chip.className='label-filter';chip.setAttribute('aria-pressed',String(selectedLabels.has(name)));filter.append(chip);}};
 const exportButton=button('CSV',()=>{const url=URL.createObjectURL(new Blob([wordCsv(filtered())],{type:'text/csv;charset=utf-8;'}));const link=el('a');link.href=url;link.download='repetitorlm-words.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 const selectionTools=el('div','saved-word-tools'),selectAll=el('input'),allLabel=el('label');selectAll.type='checkbox';allLabel.append(document.createTextNode(libraryText('Выбрать все','Select all')),selectAll);
 const removeSelected=button(libraryText('Удалить выбранные','Delete selected'),()=>{for(let index=savedWords.length-1;index>=0;index--)if(selectedKeys.has(savedWords[index].key))savedWords.splice(index,1);selectedKeys.clear();persistWords();refreshLabels();render();});
 selectAll.onchange=()=>{for(const entry of filtered()){if(selectAll.checked)selectedKeys.add(entry.key);else selectedKeys.delete(entry.key);}render();};
 selectionTools.append(removeSelected,allLabel);
 const syncSelection=entries=>{
  removeSelected.disabled=!selectedKeys.size;
  removeSelected.textContent=libraryText('Удалить выбранные','Delete selected')+(selectedKeys.size?' ('+selectedKeys.size+')':'');
  selectAll.checked=!!entries.length&&entries.every(entry=>selectedKeys.has(entry.key));
  selectAll.indeterminate=!selectAll.checked&&entries.some(entry=>selectedKeys.has(entry.key));
 };
 const render=editKey=>{
  let editToFocus;
  list.replaceChildren();
  const entries=filtered();
  syncSelection(entries);
  count.textContent=libraryText('Найдено: ','Found: ')+entries.length;
  exportButton.disabled=!entries.length;
  if(!entries.length)list.append(el('p','',libraryText('Слов пока нет или фильтру ничего не соответствует.','No words match this view.')));
  for(const entry of entries){const item=el('section','saved-word-item'),heading=el('div','saved-word-heading');
   const checkbox=el('input');checkbox.type='checkbox';checkbox.checked=selectedKeys.has(entry.key);checkbox.setAttribute('aria-label',libraryText('Выбрать ','Select ')+(entry.base||entry.word));checkbox.onchange=()=>{if(checkbox.checked)selectedKeys.add(entry.key);else selectedKeys.delete(entry.key);syncSelection(entries);};
   const restoreEditFocus=()=>render(entry.key);
   const edit=iconButton(libraryText('Изменить','Edit'),'<path d="m14 5 5 5M4 20l5-1L20 8a2 2 0 0 0-4-4L5 15z"/>',()=>{
    item.replaceChildren(dictionaryEntryForm(entry,values=>{
     Object.assign(entry,values);
     persistWords();
     restoreEditFocus();
    },restoreEditFocus));
    item.querySelector('input').focus();
   });
   edit.classList.add('dictionary-edit');
   if(entry.key===editKey)editToFocus=edit;
   heading.append(el('h3','',entry.base||entry.word),el('span','',entry.language),edit,checkbox);item.append(heading);
   if(entry.translation)item.append(el('div','dictionary-translation',entry.translation));
   const context=dictionaryContext(entry);
   if(context.trim())item.append(el('blockquote','translation-original word-context-excerpt',context));
   item.append(el('p','dictionary-definition',entry.definition||''),wordLabelEditor(entry,()=>{refreshLabels();render();}));list.append(item);
  }
  if(editKey!==undefined)(editToFocus||search).focus({preventScroll:true});
 };
 search.oninput=()=>{selectedKeys.clear();render();};refreshLabels();tools.append(search,exportButton);dialog.append(head,tools,filter,selectionTools,list);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);render();dialog.showModal();

}
const savedWordsButton=button(libraryText('Мои слова','My words'),openSavedWords);savedWordsButton.id='savedWordsButton';document.querySelector('header .toolbar').append(savedWordsButton);
function desktopSettingsLabels(){
 return ({
  Russian:['Движок модели','Встроенный','Проверить снова','Не удалось переключить движок.'],
  Polish:['Silnik modelu','Wbudowany','Sprawdź ponownie','Nie udało się zmienić silnika.']
 })[uiLanguage]||['Model engine','Built-in','Check again','Could not switch engines.'];
}
function syncDesktopSettings(){
 const row=$('desktopBackendRow');
 if(!config?.desktopBackend||row)return;
 const label=el('label');label.id='desktopBackendRow';
 const caption=el('span');caption.id='desktopBackendLabel';
 const select=el('select');select.id='desktopBackendSelect';
 select.add(new Option('','embedded'));
 select.add(new Option('Ollama','ollama'));
 select.value=config.desktopBackend;
 const notice=el('span','cache-notice');notice.setAttribute('role','status');
 select.onchange=async()=>{
  select.disabled=true;
  notice.textContent='';
  try{
   const response=await fetch('/desktop/backend',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({backend:select.value})});
   if(!response.ok)throw Error();
   location.reload();
  }catch{
   select.value=config.desktopBackend;
   notice.textContent=desktopSettingsLabels()[3];
   select.disabled=false;
  }
 };
 label.append(caption,select,notice);
 cacheControl.before(label);
 localizeSettings();
}
function localizeSettings(){
 const title=({Russian:'Настройки',Polish:'Ustawienia'})[uiLanguage]||'Settings';
 settingsButton.textContent=$('settingsTitle').textContent=title;
 settingsClose.title=t(12);
 settingsClose.setAttribute('aria-label',settingsClose.title);
 const label=({Russian:'Очистить кеш',Polish:'Wyczyść pamięć podręczną'})[uiLanguage]||'Clear cache';
 clearCacheButton.textContent=label;
 const backendSelect=$('desktopBackendSelect');
 if(backendSelect){
  const [caption,builtIn]=desktopSettingsLabels();
  $('desktopBackendLabel').textContent=caption;
  backendSelect.options[0].text=builtIn;
 }
}
const clearCacheButton=button('',()=>{
 localStorage.removeItem('repetitor.llmResponseCache');
 cacheGeneration++;
 llmResponseCache.clear();
 detectedLanguages.clear();
 cacheNotice.textContent=({Russian:'Кеш очищен',Polish:'Pamięć podręczna wyczyszczona'})[uiLanguage]||'Cache cleared';
 clearTimeout(cacheNoticeTimer);
 cacheNoticeTimer=setTimeout(()=>{cacheNotice.textContent='';},2500);
});
clearCacheButton.id='clearCacheButton';
const cacheControl=el('div','cache-control');
const cacheNotice=el('span','cache-notice');
cacheNotice.setAttribute('role','status');
let cacheNoticeTimer;
const settingsDialog=$('settingsDialog');
const settingsButton=button('',()=>settingsDialog.showModal());
const settingsClose=iconButton(t(12),'<path d="m6 6 12 12M18 6 6 18"/>',()=>settingsDialog.close());
$('settingsHeading').append(settingsClose);
cacheControl.append(clearCacheButton,cacheNotice);
$('settingsBody').append(cacheControl);
const toolbarButtons=el('div','toolbar-buttons');
savedWordsButton.before(toolbarButtons);
toolbarButtons.append(settingsButton,savedWordsButton);
let setupStatus;
function renderSetupStatus(){
 const panel=$('setupStatus');
 panel.replaceChildren();
 panel.hidden=!setupStatus||setupStatus.state==='ready';
 if(panel.hidden)return;
 const {state,version,minimum,commands,model_commands:modelCommands}=setupStatus;
 const messages={
  English:{
   stopped:'Ollama is installed but is not running.',
   unavailable:'Install Ollama or open it if it is already installed.',
   unknown_version:'Could not verify the Ollama version.',
   outdated:`Ollama ${version} is too old. Use ${minimum} or newer.`,
   unknown_models:'Could not list installed Ollama models.',
   missing_models:'Download the missing models in a terminal.',
   models:'Once Ollama is running, download the required models:',
   update:'If you installed Ollama Desktop, update it in the app or reinstall it from ollama.com/download. Restart Ollama after updating.',
   start:'Start Ollama',
   reload:'Once setup is complete, reload this page.',
  },
  Russian:{
   stopped:'Ollama установлена, но не запущена.',
   unavailable:'Установите Ollama или откройте её, если она уже установлена.',
   unknown_version:'Не удалось проверить версию Ollama.',
   outdated:`Версия Ollama ${version} устарела. Нужна ${minimum} или новее.`,
   unknown_models:'Не удалось получить список моделей Ollama.',
   missing_models:'Загрузите недостающие модели в терминале.',
   models:'После запуска Ollama загрузите нужные модели:',
   update:'Если у вас приложение Ollama, обновите его в самом приложении или переустановите с ollama.com/download. После обновления перезапустите Ollama.',
   start:'Запуск Ollama',
   reload:'Когда настройка будет готова, обновите страницу.',
  },
  Polish:{
   stopped:'Ollama jest zainstalowana, ale nie jest uruchomiona.',
   unavailable:'Zainstaluj Ollamę lub uruchom ją, jeśli jest już zainstalowana.',
   unknown_version:'Nie udało się sprawdzić wersji Ollamy.',
   outdated:`Wersja Ollamy ${version} jest za stara. Użyj ${minimum} lub nowszej.`,
   unknown_models:'Nie udało się odczytać listy modeli Ollamy.',
   missing_models:'Pobierz brakujące modele w terminalu.',
   models:'Po uruchomieniu Ollamy pobierz wymagane modele:',
   update:'Jeśli używasz aplikacji Ollama, zaktualizuj ją w aplikacji lub pobierz ponownie z ollama.com/download. Po aktualizacji uruchom Ollamę ponownie.',
   start:'Uruchom Ollamę',
   reload:'Po zakończeniu konfiguracji odśwież stronę.',
  },
 };
 const copy=messages[uiLanguage]||messages.English;
 function appendCommands(items){
  for(const [label,command] of Object.entries(items||{})){
   const row=el('div','setup-command');
   row.append(el('span','',label==='Start Ollama'?copy.start:label),el('code','',command));
   panel.append(row);
  }
 }
 panel.append(el('p','',copy[state]));
 appendCommands(commands);
 if(state==='outdated'||state==='unknown_version')panel.append(el('p','setup-model-heading',copy.update));
 if(Object.keys(modelCommands||{}).length){
  if(state!=='missing_models')panel.append(el('p','setup-model-heading',copy.models));
  appendCommands(modelCommands);
 }
 if(setupStatus.desktop){
  const retry=button(desktopSettingsLabels()[2],()=>location.reload());
  retry.classList.add('setup-reload');
  panel.append(retry);
 }else panel.append(el('p','setup-reload',copy.reload));
}
async function checkSetup(){
 try{
  const response=await fetch('/api/setup');
  if(!response.ok)return;
  setupStatus=await response.json();
  renderSetupStatus();
 }catch(error){console.warn('Could not check Ollama setup',error);}
}
async function init(){
 restoreWorkspace();localize();resizeSource();
 const setupCheck=checkSetup();
 try{
  const response=await fetch('/config.json');
  if(!response.ok)throw Error('Configuration: HTTP '+response.status);
  config=await response.json();
  syncDesktopSettings();
  $('appModel').textContent=config.tasks.translation.request?.model||config.defaults.model;
  $('appModel').title=uiLanguage==='Russian'?'Модель перевода':'Translation model';
  for(const task of Object.values(config.tasks)){
   if(Array.isArray(task.prompt))task.prompt=task.prompt.join(' ');
  }
  await setupCheck;
  if(!setupStatus||setupStatus.state==='ready')scheduleLanguage();
  renderTree();
  updateSourceActions();
 }catch(e){$('translationStatus').textContent=e.message}
}
init();
