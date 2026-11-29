/* Answers are built from the selected notebook at the time of the question. */
const conversations = new Map();
const questionsForProject = [
  'What has been decided?',
  'Where are the project files?',
  'What should I do next?'
];
let assistantView = 'ask';
const shorten = (text, limit=300) => text.length > limit ? text.slice(0,limit-1)+'…' : text;
function readNotebook(p) {
  const cards=p.stages.flatMap((stage,i)=>(p.nodes[i]||[]).map(node=>({
    ...node, stage:stage.name, index:i,
    ref:{project:p.id,tab:'canvas',index:i,id:node.id,label:stage.name+' / '+node.title}
  })));
  const decisions=[];
  for(const card of cards) {
    if(card.type==='decision'||(/^(?:(?:final|recorded) )?decision(?:$|\s*[:—-])/i.test(card.title)&&card.content&&!card.content.trim().endsWith('?'))){
      decisions.push({text:card.content?card.title+' — '+card.content:card.title,ref:card.ref});
      continue;
    }
    for(const sentence of card.content.split(/(?<=[.!?])\s+|\n+/)){
      if(/^(?:(?:final )?decision\s*[:—-]|(?:we|i|the team) (?:have |has )?(?:decided|agreed|approved|chose)\b|approved\s*:)/i.test(sentence.trim())&&!sentence.trim().endsWith('?'))
        decisions.push({text:sentence.trim(),ref:card.ref});
    }
  }
  const files=cards.filter(c=>['file','image'].includes(c.type)).map(c=>({name:c.title,place:c.stage+' canvas',ref:c.ref}));
  p.files.forEach(([name],index)=>{
    if(!files.some(f=>f.name.toLowerCase()===name.toLowerCase()))
      files.push({name,place:'Project library',ref:{project:p.id,tab:'library',index,label:'Library / '+name}});
  });
  const stage=p.stages[currentStage(p)];
  const open=p.steps.filter(step=>!step.done);
  const next=open.find(step=>step.stage===stage.name)||open[0];
  const stepRef={project:p.id,tab:'steps',label:next?'Steps / '+next.stage:'Project steps',name:next?.name};
  const list=cards.find(card=>card.type==='list'&&card.content.split('\n').some((line,i)=>line.trim()&&!card.ticks?.[i]));
  const remaining=list?.content.split('\n').find((line,i)=>line.trim()&&!list.ticks?.[i]);
  const action=next?{text:next.name,place:next.stage,ref:stepRef}:remaining?{text:remaining,place:list.stage,ref:list.ref}:null;
  const origin=cards.find(c=>c.title==='Starting context');
  return {cards,decisions,files,action,stage,origin};
}

function locateFiles(question,files) {
  const q=question.toLowerCase();
  const exact=files.filter(f=>q.includes(f.name.toLowerCase()));
  if(exact.length)return exact;
  const terms=q.replace(/[^\p{L}\p{N}]+/gu,' ').split(' ').filter(word=>word.length>1&&
    !'where is are was were the please find can could you show me my our all any of for this that in on saved stored has have do we did put locate what which file files reference references attachment attachments document documents project library uploaded upload looking named called notebook'.split(' ').includes(word));
  if(!terms.length)return files;
  return files.filter(f=>terms.every(t=>f.name.toLowerCase().includes(t)));
}
function projectAnswer(p,question) {
  const book=readNotebook(p),q=question.toLowerCase();
  const answer=(text,refs=[])=>({role:'ai',text,refs});
  const known=book.files.some(f=>q.includes(f.name.toLowerCase()));
  if(known||/\b(files?|locate|find|attachments?|references?|documents?|where (?:is|are|did))\b|\.\w{2,5}\b/.test(q)){
    const found=locateFiles(question,book.files);
    if(!found.length)return answer(book.files.length?'I couldn’t find a matching filename in this project. The library and stage canvases hold these references: '+[...new Set(book.files.map(f=>f.name))].join(', ')+'.':'This project has no attached files yet. Use the paperclip on a stage canvas to put a reference where the team will need it.',book.files.map(f=>f.ref));
    return answer(found.map(f=>f.name+' — '+f.place).join('\n'),found.map(f=>f.ref));
  }
  if(/decid|decision|agreed|approved|chosen|settled|agreement|choice/.test(q)){
    return book.decisions.length?answer(book.decisions.map(d=>d.text).join('\n\n'),book.decisions.map(d=>d.ref)):
      answer('There are no recorded decisions in '+p.title+' yet. Use “Record a decision” to put an agreed choice on the current stage canvas.');
  }
  if(/next|should|start|stuck|continue|priorit|to.do|open step/.test(q)){
    return book.action?answer('Start with “'+book.action.text+'” in '+book.action.place+'.', [book.action.ref]):
      answer('There are no open steps or unchecked canvas items. If more work remains, add its first action in Steps.',[{project:p.id,tab:'steps',label:'Project steps'}]);
  }
  if(/catch|handoff|new teammate|brief|recap|summary|summar|happened|done so far|status|where do we stand|project about/.test(q)){
    const done=p.steps.filter(s=>s.done).length;
    return answer([shorten(book.origin?.content||p.description),'Current stage: '+book.stage.name+'. '+done+' of '+p.steps.length+' steps complete.',
      book.decisions.length?'Recorded decision: '+book.decisions[book.decisions.length-1].text:'No decision recorded.',
      book.action?'Next: '+book.action.text:'No open steps.'].join('\n\n'),
      [book.origin?.ref,book.decisions.at(-1)?.ref,book.action?.ref].filter(Boolean));
  }
  const match=book.cards.find(c=>q.includes(c.title.toLowerCase()));
  return match?answer(match.content||match.title,[match.ref]):answer('I can look up recorded decisions, locate attachments by filename, suggest the next open step, or prepare a teammate recap for '+p.title+'.');
}

function sourceButtons(refs=[]) {
  const unique=[...new Map(refs.map(r=>[JSON.stringify(r),r])).values()];
  return '<div class="evidence-links">'+unique.map(ref=>`<button class="evidence-link" data-evidence="${esc(JSON.stringify(ref))}">${icon(ref.tab==='canvas'?'workflow':ref.tab==='library'?'paperclip':'list',13)} ${esc(ref.label)} ↗</button>`).join('')+'</div>';
}
function conversation(scope) {
  if(!conversations.has(scope))conversations.set(scope,[]);
  return conversations.get(scope);
}
function chatBody(p) {
  const history=conversation(state.aiScope);
  const prompts=p?questionsForProject:['Which projects are in my workspace?','What thoughts are in my inbox?'];
  return `<div class="notebook-chat" id="chat-log" role="log" aria-label="Conversation">
    ${!history.length?`<h3>${p?'Ask about this notebook':'Ask about your workspace'}</h3><p class="muted">${p?'Answers use the decisions, references, and open steps in '+esc(p.title)+'.':'Choose a project above for its decisions and files.'}</p>`:''}
    ${history.map(m=>`<article class="context-message ${m.role}"><small>${m.role==='ai'?'Svaa AI':'You'}</small><p>${esc(m.text)}</p>${sourceButtons(m.refs)}</article>`).join('')}</div>
    <div class="context-prompts">${prompts.map(q=>`<button data-prompt="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <form id="ai-form" class="context-compose"><label for="ai-input" class="eyebrow">Your question</label><div><input id="ai-input" class="input" required autocomplete="off" placeholder="${p?'Ask about '+esc(p.title)+'…':'Ask about your workspace…'}"><button class="button primary" type="submit">Ask ↗</button></div></form>`;
}
function sendAi(text) {
  const q=text?.trim();if(!q)return;
  const history=conversation(state.aiScope), p=state.projects.find(x=>x.id===state.aiScope);
  const reply=p?projectAnswer(p,q):{role:'ai',text:/idea|thought|inbox/i.test(q)?state.thoughts.filter(t=>!t.moved).map(t=>t.text).join('\n\n')||'Your inbox is clear.':state.projects.map(x=>x.title+' · '+x.stages[currentStage(x)].name).join('\n')};
  history.push({role:'user',text:q},reply);
  if(state.drawer==='assistant')renderOverlay();else render();
  const log=document.querySelector('#chat-log');if(log)log.scrollTop=log.scrollHeight;
  document.querySelector('#ai-input')?.focus();
}
function catchupBody(p) {
  const b=readNotebook(p),done=p.steps.filter(s=>s.done);
  const section=(title,body,refs=[])=>`<section><h3>${title}</h3><p>${esc(body)}</p>${sourceButtons(refs)}</section>`;
  return '<div class="catchup-sections">'+
    section('What we’re working on',b.origin?.content||p.description,b.origin?[b.origin.ref]:[])+
    section('Progress so far',p.stages.map(s=>s.name).join(' → ')+'\nCurrent stage: '+b.stage.name+'. '+(done.length?'Completed: '+done.map(x=>x.name).join(', ')+'.':'All '+p.steps.length+' steps are still open.'))+
    section('Recorded decisions',b.decisions.map(d=>d.text).join('\n\n')||'No decision has been recorded yet.',b.decisions.map(d=>d.ref))+
    section('Where the files live',b.files.map(f=>f.name+' · '+f.place).join('\n')||'No files attached yet.',b.files.map(f=>f.ref))+
    section('Where to begin',b.action?b.action.text+' · '+b.action.place:'Review the canvas and choose a first step.',b.action?[b.action.ref]:[])+
    '<button class="button primary" data-assistant-view="ask">Ask a follow-up →</button></div>';
}
function assistantControls(p){
  return `<div class="assistant-controls"><div class="segmented"><button data-assistant-view="ask" class="${assistantView==='ask'?'active':''}">Ask Svaa</button><button data-assistant-view="catchup" class="${assistantView==='catchup'?'active':''}">Teammate catch-up</button></div><button class="link-button" data-record-decision="${esc(p.id)}">+ Record a decision</button></div>`;
}
function peopleCatchup(p){
  return `<aside class="card handoff-card"><div class="eyebrow">New teammate view</div><h3>${esc(p.title)}</h3><p>Open the project canvas with a briefing on its decisions, references, and next open step.</p><button class="button primary" data-catchup="${esc(p.id)}">Open teammate catch-up →</button></aside>`;
}
function showProjectAssistant(p,view) {
  state.aiScope=p.id;assistantView=view;
  if(route()!==projectPath(p))go(projectPath(p));
  state.drawer='assistant';renderOverlay();document.querySelector('#assistant-close')?.focus();
}
const notificationsDrawer=drawerContent;
drawerContent=function(){
  if(state.drawer!=='assistant')return notificationsDrawer();
  const p=project(state.aiScope);
  return `<div class="drawer-backdrop" data-action="close-drawer"></div><aside class="drawer assistant-drawer" role="dialog" aria-modal="true" aria-label="Project assistant"><header class="modal-head"><div><span class="eyebrow">Project notebook</span><h2>${esc(p.title)}</h2></div><button id="assistant-close" class="icon-button" data-action="close-drawer" aria-label="Close assistant">×</button></header>
    ${assistantControls(p)}<div class="assistant-content">${assistantView==='ask'?chatBody(p):catchupBody(p)}</div></aside>`;
};
function ai(){
  const p=state.projects.find(x=>x.id===state.aiScope);
  return shell(`<div class="page assistant-page">${pageHead('PROJECT ASSISTANT','Svaa AI','Find a decision, locate a reference, or get oriented before your next session.')}
    <section class="card assistant-station"><header class="assistant-scope"><label for="ai-scope">Context</label><select class="select" id="ai-scope">
    ${[...state.projects,{id:'workspace',title:'Entire workspace'}].map(x=>`<option value="${esc(x.id)}" ${x.id===state.aiScope?'selected':''}>${esc(x.title)}</option>`).join('')}</select></header>
    ${p?assistantControls(p):''}<div class="assistant-content">${p&&assistantView==='catchup'?catchupBody(p):chatBody(p)}</div></section></div>`,'Svaa AI');
}
function openEvidence(ref){
  const p=state.projects.find(x=>x.id===ref.project);if(!p)return;
  if(ref.tab==='canvas'){
    studio.view='canvas';
    const pair=Object.entries(p.nodes).find(([,nodes])=>nodes.some(n=>n.id===ref.id));
    if(!pair){toast('That canvas card was removed');return;}
    p.lastStage=Number(pair[0]);state.stageIndex=p.lastStage;studio.list=false;
  }
  if(ref.tab==='steps'){
    const step=p.steps.find(s=>s.name===ref.name);
    if(step){p.lastStage=p.stages.findIndex(s=>s.name===step.stage);state.stageIndex=p.lastStage;}
    studio.view='checklist';
  }
  go(projectPath(p,ref.tab==='steps'?'canvas':ref.tab));
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    let el;
    if(ref.tab==='canvas')el=[...document.querySelectorAll('.notebook [data-piece]')].find(x=>x.dataset.piece===ref.id);
    if(ref.tab==='library')el=[...document.querySelectorAll('.library-row')].find(x=>x.querySelector('strong')?.textContent===ref.label.slice(10));
    if(ref.tab==='steps')el=[...document.querySelectorAll('.phase-task')].find(x=>x.querySelector('span')?.textContent===ref.name);
    if(el){el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',inline:'nearest'});el.classList.add('source-highlight');}
  }));
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('button');if(!btn)return;
  if(btn.dataset.catchup)showProjectAssistant(project(btn.dataset.catchup),'catchup');
  if(btn.dataset.assistantView){assistantView=btn.dataset.assistantView;state.drawer==='assistant'?renderOverlay():render();}
  if(btn.dataset.evidence)openEvidence(JSON.parse(btn.dataset.evidence));
  if(btn.dataset.recordDecision){
    const p=project(btn.dataset.recordDecision);go(projectPath(p));state.newNodeType='decision';state.editNode=null;openModal('add-node');
  }
});
