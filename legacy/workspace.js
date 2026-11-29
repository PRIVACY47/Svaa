/* Project setup and idea routing share the same material and canvas records. */
const projectTypes = ['Automatic', 'Editorial', 'Product development', 'Brand & design', 'Campaign', 'Custom'];
const templates = {
  Editorial: [['Collect','Gather material for the first issue'],['Choose angle','Pick one idea to lead with'],['Draft','Write the opening draft'],['Publish','Review the issue and share it with readers']],
  'Product development': [['Discover','Identify the core user problem'],['Plan','Choose the smallest feature to test'],['Build','Build a first working version'],['Review','Test the main user journey'],['Launch','Prepare the release']],
  'Brand & design': [['Discover','Review the brief and references'],['Direction','Choose a visual direction'],['Design','Develop the first concept'],['Deliver','Review and hand over the final work']],
  Campaign: [['Brief','Define the audience and goal'],['Plan','Choose a channel and message'],['Produce','Create the first campaign asset'],['Launch','Publish and collect feedback']],
  General: [['Gather','Review the starting material'],['Shape','Choose a direction'],['Make','Complete the first draft'],['Review','Check the outcome and share it']]
};
let builder;
let inboxFilter='Inbox', destinationProject;
function startBuilder(idea,context=''){
  builder={name:idea?idea.text.split(/[.!?\n]/)[0].split(/\s+/).slice(0,7).join(' '):'',context,type:'Automatic',custom:'',files:[],ideas:idea?[idea.id]:[],plan:[]};
  openModal('builder');
}
function planFor(d){
  const ideas=state.thoughts.filter(t=>d.ideas.includes(t.id));
  const text=[d.name,d.context,d.custom,...ideas.map(t=>t.text),...d.files.map(f=>f.name)].join(' ');
  let type=d.type;
  if(!templates[type]){
    if(/newsletter|interview|essay|editorial|podcast|article/i.test(text))type='Editorial';
    else if(/software|feature|saas|development|mobile app|prototype/i.test(text))type='Product development';
    else if(/brand|identity|design|logo/i.test(text))type='Brand & design';
    else if(/launch|campaign|event|marketing/i.test(text))type='Campaign';
    else type='General';
  }
  const plan=templates[type].map(([phase,task])=>({phase,task}));
  if(d.files.length)plan[0].task='Review '+d.files[0].name+(d.files.length>1?' and the other references':'');
  else if(ideas.length)plan[0].task='Review the idea “'+shorten(ideas[0].text,62)+'”';
  else plan[0].task+=' for '+d.name.trim();
  return plan;
}
function rememberBuilder(){
  if(!$('#build-name'))return;
  builder.name=$('#build-name').value;builder.context=$('#build-notes').value;
  builder.type=$('#build-type').value;builder.custom=$('#build-custom')?.value||builder.custom;
  builder.ideas=[...document.querySelectorAll('[name="build-idea"]:checked')].map(x=>x.value);
  builder.plan=[...document.querySelectorAll('.plan-line')].map(row=>({phase:row.querySelector('.phase-input').value,task:row.querySelector('.task-input').value}));
}
function builderModal(){
  const d=builder, ideas=state.thoughts.filter(t=>!t.moved||d.ideas.includes(t.id));
  const attachments=d.files.map((f,i)=>`<span class="attached-chip">${icon('paperclip',13)} ${esc(f.name)} <button aria-label="Remove ${esc(f.name)}" data-remove-file="${i}">×</button></span>`).join('');
  const plan=d.plan.map((s,i)=>`<div class="plan-line"><span>${String(i+1).padStart(2,'0')}</span><div><input aria-label="Phase ${i+1}" class="phase-input" value="${esc(s.phase)}"><input aria-label="Next step ${i+1}" class="task-input" value="${esc(s.task)}"></div><div class="plan-tools"><button aria-label="Move phase ${i+1} up" data-plan-move="-1" data-index="${i}" ${i===0?'disabled':''}>↑</button><button aria-label="Move phase ${i+1} down" data-plan-move="1" data-index="${i}" ${i===d.plan.length-1?'disabled':''}>↓</button><button aria-label="Remove phase ${i+1}" data-remove-phase="${i}">×</button></div></div>`).join('');
  return modalFrame('New project',`<label class="field"><span>Project name</span><input class="input" id="build-name" placeholder="e.g. Studio founders newsletter" value="${esc(d.name)}"></label>
    <label class="field"><span>Notes and links <small>optional</small></span><textarea class="textarea" id="build-notes" placeholder="Paste a brief, loose thoughts, or a few links…">${esc(d.context)}</textarea></label>
    <label class="field"><span>Project type</span><select class="select" id="build-type">${projectTypes.map(x=>`<option ${x===d.type?'selected':''}>${x}</option>`).join('')}</select></label>
    <label class="field" id="custom-type-field" ${d.type==='Custom'?'':'hidden'}><span>Custom type</span><input id="build-custom" class="input" value="${esc(d.custom)}" placeholder="e.g. Workshop"></label>
    <div class="material-pickers"><label class="file-drop">${icon('paperclip')} <strong>Attach files</strong><small>Choose or drop files here</small><input id="build-files" type="file" multiple></label>
    <details class="idea-picker" ${d.ideas.length?'open':''}><summary>${icon('inbox')} Saved ideas <span>${d.ideas.length||''}</span></summary><div>${ideas.map(t=>`<label><input type="checkbox" name="build-idea" value="${esc(t.id)}" ${d.ideas.includes(t.id)?'checked':''}>${esc(t.text)}</label>`).join('')||'Your idea inbox is empty.'}</div></details></div>
    <div class="attached-chips">${attachments}</div>
    <div class="plan-heading"><h3>Project steps</h3><button class="button soft" data-build="generate">${icon('sparkles',16)} ${plan?'Regenerate with AI':'Generate with AI'}</button></div>
    <div id="proposed-plan">${plan||'<p class="plan-empty">Generate a starting plan from your material, then edit it here.</p>'}</div>
    ${plan?'<button class="link-button" data-build="add">+ Add phase</button>':''}`,
    `<span class="tiny muted">${d.plan.length?d.plan.length+' phases':'Steps are editable'}</span><button class="button primary" data-build="create" ${d.plan.length?'':'disabled'}>Open project canvas →</button>`);
}
function placeCard(nodes,type,title,content,extras={}){
  const k=nodes.length;
  const card={id:uid(),type,title,content,x:42+(k%3)*300,y:48+Math.floor(k/3)*230,...extras};
  nodes.push(card);return card;
}
function addIdeaCard(t,p,index){
  const card=placeCard(p.nodes[index]??=[], 'idea',shorten(t.text.split(/[.!?\n]/)[0]||'Saved idea',65),t.text);
  t.moved=true;t.project=p.id;t.card=card.id;
}
function createFromBuilder(){
  const d=builder;
  if(!d.name.trim()){ $('#build-name').focus();toast('Give your project a name');return; }
  const plan=d.plan.map(s=>({phase:s.phase.trim(),task:s.task.trim()}));
  if(!plan.length||plan.some(s=>!s.phase||!s.task)||new Set(plan.map(s=>s.phase.toLowerCase())).size!==plan.length){
    toast('Give each phase a distinct name and a next step');return;
  }
  let id=slug(d.name);while(state.projects.some(p=>p.id===id))id=slug(d.name)+'-'+uid();
  const p={id,title:d.name.trim(),description:d.context.trim()||state.thoughts.find(t=>d.ideas.includes(t.id))?.text||d.name.trim(),category:d.type==='Custom'?d.custom.trim()||'Custom':d.type==='Automatic'?'Project':d.type,
    color:'#e1eada',symbol:d.name.trim()[0].toUpperCase(),status:'In motion',updated:'Just now',lastStage:0,files:[],nodes:{},activity:[['You created this project','Just now']],
    stages:plan.map((s,i)=>({name:s.phase,state:i===0?'In motion':'Later'})), steps:plan.map(s=>({stage:s.phase,name:s.task,done:false}))};
  p.summary=p.description;p.next=p.steps[0].name;
  p.stages.forEach((stage,i)=>{p.nodes[i]=[];placeCard(p.nodes[i],'plan','Next steps','');});
  const first=p.nodes[0];
  if(d.context.trim())placeCard(first,'note','Starting context',d.context.trim());
  const links=d.context.match(/https?:\/\/[^\s<>"']+/gi)||[];
  for(const link of new Set(links)){const url=link.replace(/[.,;)]+$/,'');placeCard(first,'link',url,url);}
  for(const f of d.files){
    const size=Math.max(1,Math.ceil(f.size/1024))+' KB';
    const image=/^image\/(png|jpeg|gif|webp)$/.test(f.type);
    placeCard(first,image?'image':'file',f.name,size+' · Local reference',image?{preview:URL.createObjectURL(f)}:{});
    p.files.push([f.name,size,'You · Just now']);
  }
  state.thoughts.filter(t=>d.ideas.includes(t.id)).forEach(t=>addIdeaCard(t,p,0));
  state.projects.unshift(p);state.stageIndex=0;studio.view='canvas';go(projectPath(p));toast('Your canvas is ready');
}
function addBuildFiles(files){
  rememberBuilder();
  for(const file of files)if(!builder.files.some(f=>f.name===file.name&&f.size===file.size&&f.lastModified===file.lastModified))builder.files.push(file);
  renderOverlay();
}
function destinationModal(){
  const t=state.thoughts.find(t=>t.id===state.activeThought),p=project(destinationProject);
  return modalFrame('Add idea to canvas',`<blockquote class="idea-quote">${esc(t.text)}</blockquote><label class="field"><span>Existing project</span><select class="select" id="idea-project">${state.projects.map(x=>`<option value="${esc(x.id)}" ${x.id===p.id?'selected':''}>${esc(x.title)}</option>`).join('')}</select></label><label class="field"><span>Phase</span><select class="select" id="idea-phase">${p.stages.map((s,i)=>`<option value="${i}" ${i===currentStage(p)?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>`,
    '<button class="link-button" data-idea-new>Create a new project</button><button class="button primary" data-idea-place>Add to this canvas →</button>');
}
document.addEventListener('change',e=>{
  if(e.target.id==='build-files')addBuildFiles(e.target.files);
  if(e.target.id==='build-type')$('#custom-type-field').hidden=e.target.value!=='Custom';
  if(e.target.name==='build-idea')$('.idea-picker summary span').textContent=document.querySelectorAll('[name="build-idea"]:checked').length||'';
  if(e.target.id==='idea-project'){destinationProject=e.target.value;renderOverlay();}
});
document.addEventListener('dragover',e=>{if(e.target.closest('.file-drop'))e.preventDefault();});
document.addEventListener('drop',e=>{if(e.target.closest('.file-drop')){e.preventDefault();addBuildFiles(e.dataTransfer.files);}});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.build||b.hasAttribute('data-plan-move')||b.hasAttribute('data-remove-phase')||b.hasAttribute('data-remove-file')){
    rememberBuilder();
    if(b.dataset.build==='generate'){
      if(!builder.name.trim()){toast('Give your project a name');$('#build-name').focus();return;}
      builder.plan=planFor(builder);
    }else if(b.dataset.build==='create'){createFromBuilder();return;}
    else if(b.dataset.build==='add')builder.plan.push({phase:'',task:''});
    else if(b.hasAttribute('data-remove-file'))builder.files.splice(Number(b.dataset.removeFile),1);
    else if(b.hasAttribute('data-remove-phase'))builder.plan.splice(Number(b.dataset.removePhase),1);
    else{const i=Number(b.dataset.index),j=i+Number(b.dataset.planMove);[builder.plan[i],builder.plan[j]]=[builder.plan[j],builder.plan[i]];}
    renderOverlay();
    if(b.dataset.build==='generate')$('#proposed-plan').scrollIntoView({block:'nearest'});
  }
  if(b.dataset.ideaTarget){state.activeThought=b.dataset.ideaTarget;destinationProject=studio.lastProject;openModal('idea-destination');}
  if(b.hasAttribute('data-idea-new'))startBuilder(state.thoughts.find(t=>t.id===state.activeThought));
  if(b.hasAttribute('data-idea-place')){
    const p=project(destinationProject),i=Number($('#idea-phase').value),t=state.thoughts.find(t=>t.id===state.activeThought);
    addIdeaCard(t,p,i);p.activity.unshift(['You added an idea to '+p.stages[i].name,'Just now']);p.lastStage=i;state.stageIndex=i;studio.view='canvas';go(projectPath(p));toast('Idea added to '+p.stages[i].name);
  }
});
document.addEventListener('submit',e=>{
  if(!e.target.matches('.idea-composer'))return;
  e.preventDefault();
  const text=$('#quick-idea').value.trim();if(!text)return;
  state.thoughts.unshift({id:uid(),text,tag:'Idea',date:'Just now',moved:false});
  inboxFilter='Inbox';go('thoughts');toast('Idea saved');
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ideaFilter){inboxFilter=b.dataset.ideaFilter;render();}
  if(b.dataset.linkedIdea){
    const t=state.thoughts.find(t=>t.id===b.dataset.linkedIdea);
    openEvidence({project:t.project,tab:'canvas',id:t.card});
  }
  if(b.hasAttribute('data-voice-demo')){state.captureType='voice';state.voiceActive=false;openModal('capture');}
  if(b.dataset.selectMode){applyHomeMode(b.dataset.selectMode);render();document.querySelector('[data-select-mode="'+state.archetype+'"]')?.focus();}
  if(b.dataset.overviewFilter){overviewFilter=b.dataset.overviewFilter;render();document.querySelector('[data-overview-filter="'+overviewFilter+'"]')?.focus();}
  if(b.dataset.guidance){showProjectAssistant(project(b.dataset.guidance),'ask');sendAi('What should I do next?');}
  if(b.dataset.homeOpen){
    const p=project(b.dataset.homeOpen);
    p.lastStage=Math.max(0,Number(b.dataset.homeStage));state.stageIndex=p.lastStage;
    studio.view=b.dataset.homeView;go(projectPath(p));
  }
  if(b.dataset.threadCard)openEvidence({project:b.dataset.threadProject,tab:'canvas',id:b.dataset.threadCard});
  if(b.dataset.projectView){studio.view=b.dataset.projectView;studio.first=null;render();}
});
document.addEventListener('change',e=>{
  if(!e.target.hasAttribute('data-phase-task'))return;
  const p=currentProject(),step=p.steps[Number(e.target.dataset.phaseTask)];
  step.done=e.target.checked;p.activity.unshift([step.done?'Completed '+step.name:'Reopened '+step.name,'Just now']);refreshBook();
});
function phasePlanModal(){
  const p=currentProject(),name=p.stages[stageIndexFor(p)].name;
  const fields=p.steps.map((s,i)=>s.stage===name?`<label class="field"><span>Step</span><input class="input existing-task" data-index="${i}" value="${esc(s.name)}"></label>`:'').join('');
  return modalFrame('Edit next steps',fields+'<label class="field"><span>Add a step</span><input class="input" id="extra-task" placeholder="A concrete next action"></label>','<span></span><button class="button primary" data-save-plan>Save steps</button>');
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-edit-plan]'))openModal('phase-plan');
  if(e.target.closest('[data-save-plan]')){
    const p=currentProject(),fields=[...document.querySelectorAll('.existing-task')];
    if(fields.some(input=>!input.value.trim())){toast('Give each step a name');return;}
    fields.forEach(input=>{p.steps[Number(input.dataset.index)].name=input.value.trim();});
    const extra=$('#extra-task').value.trim();
    if(extra)p.steps.push({name:extra,stage:p.stages[stageIndexFor(p)].name,done:false});
    closeOverlay();render();
  }
});
