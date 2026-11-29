/* The notebook keeps each stage's material, links and drawings together. */
const icon = (name, size = 18) => '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(lineIcons[name]||'')+'</svg>';
const brand = '<img src="assets/svaa.png" alt=""><strong>Svaa</strong>';
const toolsForCanvas = [
  ['select','mouse-pointer-2','Select and move'],['pan','hand','Pan'],
  ['draw','pencil','Sketch'],['erase-ink','undo-2','Undo last stroke'],['connect','workflow','Connect cards'],
  ['note','sticky-note','Add note'],['idea','sparkles','Add idea'],
  ['list','list','Add list'],['link','link-2','Add link'],['attach','paperclip','Attach file']
];
const studio = {mode:'select', zoom:innerWidth<=600?.78:innerWidth<=1100?.76:1, first:null, gesture:null, lastProject:'aster', lastStage:{aster:1}, list:false};
let uid = () => 's'+Math.random().toString(36).slice(2);
const seedProject = project('aster');
seedProject.nodes[0].push({id:'aster-positioning',type:'decision',title:'Audience and offer',content:'Lead with practical brand strategy for small creative businesses.',x:170,y:316});
seedProject.nodes[1] = [
  {id:'brief',type:'note',title:'The studio brief',content:'Give independent founders a clearer way to tell their story. Lead with the change Aster makes for a client.',x:48,y:82},
  {id:'identity',type:'specimen',title:'Identity study',content:'Direction 02 · Forest & paper',x:366,y:38},
  {id:'decision',type:'idea',title:'Which story leads?',content:'The Field Supply case study shows the clearest before and after. Ask Maya for the original brief.',x:693,y:100},
  {id:'narrative',type:'list',title:'Homepage story',content:'Introduce the studio\nShow the change\nInvite a conversation',x:145,y:304},
  {id:'reference',type:'file',title:'Identity explorations.pdf',content:'Maya’s three directions for the relaunch.',x:540,y:331}
];
seedProject.relationships={1:[['brief','identity'],['identity','decision'],['brief','narrative'],['identity','reference']]};
const homeModeKey = 'svaa.home.mode';
state.archetype='lightning';
try { const saved=localStorage.getItem(homeModeKey); if(Object.hasOwn(archetypes,saved))state.archetype=saved; } catch { /* Storage is optional in local demos. */ }
const stageIndexFor = p=>Math.min(Math.max(state.stageIndex,0),p.stages.length-1);
const cardTypes={plan:['list','Phase plan'],decision:['check','Decision'],note:['sticky-note','Note'],idea:['sparkles','Idea'],list:['list','Checklist'],link:['link-2','Link'],file:['paperclip','Reference'],specimen:['palette','Brand study'],image:['image','Image']};
const primaryNav=[['home','house','Home'],['thoughts','inbox','Ideas'],['style','compass','Modes']];
shell=function(content,crumb){
  const here=route().split('/')[0];
  const nav=primaryNav.map(([path,symbol,name])=>`<button class="side-link ${here===path?'active':''}" data-route="${path}">${icon(symbol,19)} ${name}</button>`).join('');
  return `<div class="mobile-scrim ${state.mobileNav?'show':''}" data-action="close-nav"></div><div class="app-shell simple-shell"><aside class="sidebar ${state.mobileNav?'open':''}"><button class="wordmark" data-route="home" aria-label="Svaa home">${brand}</button><nav aria-label="Workspace">${nav}</nav><button class="workspace-owner" data-route="settings"><span class="avatar">SK</span><span>Samira’s studio<small>Preferences</small></span>${icon("chevron-right",14)}</button></aside><main class="main"><header class="topbar"><div class="row"><button class="icon-button mobile-menu" data-action="mobile-menu" aria-label="Open menu">${icon('menu')}</button><span class="bread">Workspace ${icon('chevron-right',13)} <b>${esc(crumb)}</b></span></div></header>${content}</main></div>`;
};
function specimen(){
 return '<div class="specimen"><small>ASTER &nbsp; / &nbsp; IDENTITY STUDY</small><div class="petals" aria-hidden="true">'+Array.from({length:12},(_,i)=>'<i style="--r:'+i*15+'deg"></i>').join('')+'</div><em>Aster Studio</em></div>';
}
function notebookData(p,i){
 const nodes=p.nodes[i]||=[];
 if(!nodes.some(n=>n.type==='plan')&&p.steps.some(s=>s.stage===p.stages[i].name)){
   const bottom=nodes.length?Math.max(...nodes.map(n=>n.y))+215:48;
   nodes.push({id:uid(),type:'plan',title:'Next steps',content:'',x:42,y:bottom});
 }
 p.relationships??={}; p.drawings??={};
 const edges=p.relationships[i]??=(nodes.slice(1).map(n=>[nodes[0].id,n.id]));
 const ink=p.drawings[i]??=[];
 return {nodes,edges,ink};
}
function paths(data){
 return data.edges.map(([a,b])=>{
  const first=data.nodes.find(n=>n.id===a),second=data.nodes.find(n=>n.id===b);
  if(!first||!second)return '';
  const right=first.x<second.x;
  const x=first.x+(right?224:0),y=first.y+64,xx=second.x+(right?0:224),yy=second.y+64;
  const mx=(x+xx)/2;
  return '<path d="M'+x+' '+y+' C'+mx+' '+y+' '+mx+' '+yy+' '+xx+' '+yy+'" /><circle cx="'+x+'" cy="'+y+'" r="3"/><circle cx="'+xx+'" cy="'+yy+'" r="3"/>';
 }).join('')+data.ink.map(points=>'<polyline class="ink" points="'+points.map(p=>p.join(',')).join(' ')+'"/>').join('');
}
function notebookCard(n,p,i){
 if(n.type==='plan'){
   return `<article tabindex="0" class="paper-card type-plan" data-piece="${esc(n.id)}" style="left:${n.x}px;top:${n.y}px"><header><span>${icon('list',13)} Phase plan</span><button data-edit-plan aria-label="Edit next steps">•••</button></header><h4>Next steps</h4>${phaseTasks(p,i)}</article>`;
 }
 let [symbol,label]=cardTypes[n.type]||cardTypes.note;
 let body=n.type==='specimen'?specimen():n.preview?'<img class="attached-picture" src="'+esc(n.preview)+'" alt="'+esc(n.title)+'">':'';
 const content=n.type==='list'?'<ul>'+n.content.split('\n').map((x,i)=>'<li><button class="tick-box" aria-label="Toggle '+esc(x)+'" aria-pressed="'+!!n.ticks?.[i]+'" data-tick="'+i+'">'+(n.ticks?.[i]?'✓':'')+'</button>'+esc(x)+'</li>').join('')+'</ul>':'<p>'+esc(n.content)+'</p>';
 return '<article tabindex="0" aria-label="'+esc(label+' · '+n.title)+'" class="paper-card type-'+esc(n.type)+'" data-piece="'+esc(n.id)+'" style="left:'+n.x+'px;top:'+n.y+'px"><header><span>'+icon(symbol,13)+label+'</span><button data-action="edit-node" data-id="'+esc(n.id)+'" aria-label="Edit '+esc(n.title)+'">•••</button></header>'+body+'<h4>'+esc(n.title)+'</h4>'+content+'</article>';
}
function currentStage(p){
 return Math.min(p.lastStage??Math.max(0,p.stages.findIndex(s=>s.state==='In motion')),p.stages.length-1);
}
function boardHTML(p,i){
 const data=notebookData(p,i);
 const w=Math.max(975,...data.nodes.map(n=>n.x+280)), h=Math.max(530,...data.nodes.map(n=>n.y+250));
 return '<div class="board-sizer" style="width:'+w*studio.zoom+'px;height:'+h*studio.zoom+'px"><div class="board-plane" style="width:'+w+'px;height:'+h+'px;transform:scale('+studio.zoom+')"><svg class="threads" aria-hidden="true">'+paths(data)+'</svg>'+data.nodes.map(n=>notebookCard(n,p,i)).join('')+'</div></div>';
}
const projectViews=[['canvas','layout-dashboard','Canvas'],['map','network','Mind map'],['checklist','list','Checklist'],['document','notebook-pen','Document']];
function phaseTasks(p,i){
  return p.steps.map((step,index)=>step.stage===p.stages[i].name?`<label class="phase-task"><input type="checkbox" data-phase-task="${index}" ${step.done?'checked':''}><span>${esc(step.name)}</span></label>`:'').join('');
}
function editCardButton(n,label='Edit'){
  return `<button class="link-button" data-action="edit-node" data-id="${esc(n.id)}" aria-label="Edit ${esc(n.title)}">${label}</button>`;
}
function materialBody(n){
  if(n.type==='list')return '<ul class="sheet-list">'+n.content.split('\n').map((s,i)=>`<li><button class="tick-box" aria-label="Toggle ${esc(s)}" aria-pressed="${!!n.ticks?.[i]}" data-tick="${i}">${n.ticks?.[i]?'✓':''}</button>${esc(s)}</li>`).join('')+'</ul>';
  return (n.preview?`<img class="attached-picture" src="${esc(n.preview)}" alt="${esc(n.title)}">`:'')+'<p>'+esc(n.content)+'</p>';
}
function materialRow(n){
  return `<article class="sheet-item" data-piece="${esc(n.id)}"><header><small>${esc((cardTypes[n.type]||cardTypes.note)[1])}</small>${editCardButton(n)}</header><h3>${esc(n.title)}</h3>${materialBody(n)}</article>`;
}
function phaseView(p,i,data){
  const nodes=data.nodes.filter(n=>n.type!=='plan'), tasks=phaseTasks(p,i), stage=esc(p.stages[i].name);
  if(studio.view==='map'){
    const mapNode=n=>{
      const peers=data.edges.filter(pair=>pair.includes(n.id)).map(pair=>data.nodes.find(x=>x.id===pair.find(id=>id!==n.id))).filter(Boolean);
      return `<article class="map-branch" data-piece="${esc(n.id)}"><small>${esc((cardTypes[n.type]||cardTypes.note)[1])}</small><strong>${esc(n.title)}</strong>${n.type==='plan'?tasks:editCardButton(n,'Open card')}${peers.length?'<small>Connected to '+esc(peers.map(x=>x.title).join(', '))+'</small>':''}</article>`;
    };
    return `<div class="phase-map"><div class="map-root">${icon('network')}<strong>${stage}</strong></div><div class="map-branches">${data.nodes.map(mapNode).join('')||'<p>Add a card to start this map.</p>'}</div></div>`;
  }
  const taskSection=`<section class="sheet-item"><h3>Next steps</h3>${tasks||'<p>No steps in this phase yet.</p>'}${button('+ Add step','add-step','soft')}</section>`;
  if(studio.view==='checklist')return `<div class="phase-sheet">${taskSection}${nodes.filter(n=>n.type==='list').map(materialRow).join('')}<details class="sheet-materials" open><summary>Supporting material · ${nodes.filter(n=>n.type!=='list').length}</summary>${nodes.filter(n=>n.type!=='list').map(materialRow).join('')}</details></div>`;
  if(studio.view==='document')return `<div class="phase-sheet document-sheet"><h2>${stage}</h2>${nodes.map(materialRow).join('')}${taskSection}</div>`;
  return '<div class="board-scroll mode-'+studio.mode+'">'+boardHTML(p,i)+'</div>';
}
canvasTab=function(p){
  const i=stageIndexFor(p),data=notebookData(p,i),board=studio.view==='canvas';
  const rail=p.stages.map((s,j)=>`<button data-action="select-stage" data-index="${j}" class="${i===j?'selected':''}" aria-pressed="${i===j}"><small>${String(j+1).padStart(2,'0')}</small>${esc(s.name)}</button>`).join('');
  const tools=toolsForCanvas.filter(([mode])=>board||['note','list','idea','link','attach'].includes(mode)).map(([mode,symbol,label])=>`<button title="${label}" aria-label="${label}" data-tool="${mode}" class="${board&&studio.mode===mode?'selected':''}">${icon(symbol,16)}</button>`).join('');
  return `<section class="notebook"><div class="stage-rail">${rail}<button data-action="manage-stages" aria-label="Edit phases" title="Edit phases">${icon('settings',15)}</button></div><div class="notebook-head"><strong>${esc(p.stages[i].name)}</strong><small>${data.nodes.length} cards</small></div>${phaseView(p,i,data)}<footer class="board-footer"><div class="tool-dock" role="toolbar" aria-label="Canvas tools">${tools}</div>${board?'<div class="zoom-controls"><button data-zoom="-0.15" aria-label="Zoom out">−</button><button data-zoom="fit" aria-label="Fit canvas">'+Math.round(studio.zoom*100)+'%</button><button data-zoom="0.15" aria-label="Zoom in">+</button></div>':''}</footer><input hidden multiple type="file" id="notebook-files"></section>`;
};
const oldProjectPage=projectPage;
projectPage=function(id,tab){
  const p=project(id);
  studio.lastProject=p.id;state.aiScope=p.id;state.stageIndex=stageIndexFor(p);p.lastStage=state.stageIndex;
  if(tab!=='canvas')return oldProjectPage(id,tab);
  studio.view||='canvas';
  const views=projectViews.map(([key,symbol,label])=>`<button data-project-view="${key}" aria-pressed="${studio.view===key}" class="${studio.view===key?'active':''}">${icon(symbol,15)}${label}</button>`).join('');
  return shell(`<div class="page project-work"><div class="work-heading"><div><span class="label-line">${esc(p.category)}</span><h1>${esc(p.title)}</h1></div><div class="head-actions">${button('Share','share')}${button(icon('sparkles',17)+' Ask AI','ask-project','primary')}</div></div><div class="project-toolbar"><div class="view-switch" role="group" aria-label="Project view">${views}</div><button class="button" data-action="add-node" data-type="note">${icon('plus',15)} Add card</button></div>${canvasTab(p)}</div>`,'Project');
};
function projectArt(p){
 if(p.id==='aster')return specimen();
 if(p.id==='fieldnotes')return '<div class="project-art field"><small>AN INDEPENDENT NEWSLETTER</small><em>Fieldnotes.</em><span>Essays on creative work</span></div>';
 if(p.id==='svaa')return '<div class="project-art launch"><small>SVAA &nbsp; / &nbsp; BETA</small><div class="ripple"></div><em>First release</em></div>';
 return '<div class="project-art fresh"><small>PROJECT NOTEBOOK</small><em>'+esc(p.title)+'</em></div>';
}
projectCard=function(p){
 return '<article class="card project-card studio-project" tabindex="0" data-route="'+projectPath(p)+'">'+projectArt(p)+'<div class="project-meta"><div class="row between"><span class="eyebrow">'+esc(p.category)+'</span>'+pill(p.status,p.status==='In motion'?'green':'amber')+'</div><h3>'+esc(p.title)+'</h3><small>'+esc(p.stages[currentStage(p)].name)+' stage · '+p.steps.filter(s=>s.done).length+' of '+p.steps.length+' steps</small><div class="progress-track"><div class="progress-fill" style="width:'+progress(p)+'%"></div></div></div></article>';
};
function ideaComposer(){
  return `<form class="idea-composer"><label for="quick-idea">What’s on your mind?</label><textarea id="quick-idea" placeholder="A thought, a link, a line you want to keep…" required></textarea><div><button type="button" class="link-button" data-voice-demo>${icon('mic',15)} Voice note</button><button class="button primary" type="submit">Save idea</button></div></form>`;
}
function applyHomeMode(mode) {
  if (!Object.hasOwn(archetypes, mode)) return;
  state.archetype = mode;
  state.homeComparison = false;
  try { localStorage.setItem(homeModeKey, mode); } catch { /* Local files may disable storage. */ }
}
function homeProjectList(items){
  if(!items.length)return '<p class="muted">Your other projects will appear here.</p>';
  return '<div class="home-project-list">'+items.map(p=>`<button data-route="${projectPath(p)}"><span><strong>${esc(p.title)}</strong><small>${esc(p.stages[currentStage(p)].name)}</small></span>${icon('chevron-right',15)}</button>`).join('')+'</div>';
}
function homeProjectButton(p,label,view='canvas',stage=currentStage(p)){
  return `<button class="button primary" data-home-open="${esc(p.id)}" data-home-view="${view}" data-home-stage="${stage}">${esc(label)} ${icon('arrow-up-right',15)}</button>`;
}
function openSteps(p) {
  const phase=p.stages[currentStage(p)].name;
  const pending=p.steps.filter(step=>!step.done);
  return [...pending.filter(step=>step.stage===phase),...pending.filter(step=>step.stage!==phase)];
}
function phaseFor(p,step) {
  const index=p.stages.findIndex(stage=>stage.name===step?.stage);
  return index<0?currentStage(p):index;
}
function projectTile(p,compact=false) {
  const steps=openSteps(p), pct=progress(p);
  return `<button class="work-tile" data-home-open="${esc(p.id)}" data-home-stage="${currentStage(p)}" data-home-view="canvas">
    <span class="tile-caption"><span class="project-initial">${esc(p.title[0])}</span>${esc(p.stages[currentStage(p)].name)}</span>
    <strong>${esc(p.title)}</strong><span class="tile-meter"><progress value="${pct}" max="100" aria-label="Project progress"></progress><b>${pct}%</b></span>
    ${steps.slice(0,compact?1:2).map(step=>`<span class="tile-task">${icon('chevron-right',13)}${esc(step.name)}</span>`).join('')||'<span class="tile-task">No open steps</span>'}</button>`;
}
function lightningHome(last){
  const ordered=[last,...state.projects.filter(p=>p!==last)];
  const moving=ordered.filter(p=>openSteps(p).length);
  const p=moving[0]||last, next=openSteps(p)[0], phase=phaseFor(p,next);
  const wins=moving.flatMap(item=>openSteps(item).filter(step=>step.quickWin&&step!==next).map(step=>({item,step})));
  return `<div class="momentum-counts"><span>${icon('workflow',19)} Momentum</span><span><b>${moving.length}</b> Projects moving</span><span><b>${wins.length}</b> Quick wins</span><span><b>${next?1:0}</b> Next step ready</span></div>
    <div class="desk-columns"><div><section class="feature-panel momentum"><small>Start here · ${esc(p.stages[phase].name)}</small><h2>${esc(next?.name||'All caught up')}</h2><p>${esc(p.title)}</p>${homeProjectButton(p,next?'Start this step':'Open canvas',next?'checklist':'canvas',phase)}</section>
    <h2 class="desk-heading">Projects in motion</h2><div class="tile-grid motion-grid">${moving.map(item=>projectTile(item,true)).join('')||'<p>No projects have open steps.</p>'}</div></div>
    <aside class="desk-rail"><h2>Quick wins</h2>${wins.map(({item,step})=>`<button class="win" data-home-open="${esc(item.id)}" data-home-view="checklist" data-home-stage="${phaseFor(item,step)}"><small>${esc(item.title)}</small><strong>${esc(step.name)}</strong><span>${esc(step.stage)} ${icon('arrow-up-right',14)}</span></button>`).join('')||'<p>No quick wins left. Your next project step is ready when you are.</p>'}</aside></div>`;
}
function deepHome(p){
  const i=currentStage(p),stage=p.stages[i],cards=p.nodes[i]||[];
  const note=cards.find(n=>n.type==='note'&&n.content.trim())||cards.find(n=>n.type==='idea'&&n.content.trim());
  const done=p.steps.filter(s=>s.stage===stage.name&&s.done).length,total=p.steps.filter(s=>s.stage===stage.name).length;
  return `<div class="reading-layout"><section class="session-paper"><small>Resume session · ${esc(stage.name)}</small><h2>${esc(p.title)}</h2><hr><h3>${esc(note?.title||'Project brief')}</h3><p>${esc(note?.content||p.description)}</p>${homeProjectButton(p,'Resume document','document')}</section><aside class="session-index"><h2>Session details</h2><p>${esc(stage.name)} · ${done} of ${total} steps done</p><h3>Other projects</h3>${homeProjectList(state.projects.filter(item=>item!==p))}</aside></div>`;
}
function branchingHome(){
  const loose=state.thoughts.filter(t=>!t.moved);
  const groups=state.projects.map(p=>{
    const ideas=Object.values(p.nodes).flat().filter(n=>n.type==='idea');
    return `<section class="thread-project"><button class="thread-root" data-route="${projectPath(p)}">${icon('git-branch',15)} ${esc(p.title)}</button><div class="thread-leaves">${ideas.map(n=>`<button data-thread-project="${esc(p.id)}" data-thread-card="${esc(n.id)}">${esc(n.title)} ↗</button>`).join('')||'<small>No ideas linked yet</small>'}</div></section>`;
  }).join('');
  return `<div class="thread-layout"><section><h2>Ideas on your canvases</h2>${groups}</section><aside><h2>Ideas to place</h2>${loose.slice(0,3).map(t=>`<article><p>${esc(t.text)}</p><button class="link-button" data-idea-target="${esc(t.id)}">Add to canvas →</button></article>`).join('')||'<p>Your idea inbox is clear.</p>'}<button class="link-button" data-route="thoughts">Open Ideas →</button></aside></div>`;
}
let overviewFilter='Active';
const overviewFilters={'Active':p=>progress(p)<100,'In progress':p=>progress(p)<100&&p.status==='In motion','Gathering context':p=>progress(p)<100&&p.status==='Exploring','Waiting':p=>p.status==='Waiting','All':()=>true};
function visualHome(p){
  const items=state.projects.filter(overviewFilters[overviewFilter]), steps=openSteps(p);
  return `<div class="desk-columns overview"><section><div class="overview-filters" aria-label="Project status">${Object.keys(overviewFilters).map(name=>`<button data-overview-filter="${name}" aria-pressed="${name===overviewFilter}">${name}</button>`).join('')}</div><div class="tile-grid">${items.map(item=>projectTile(item)).join('')||`<div class="empty-overview"><p>No projects in this group.</p><button class="link-button" data-overview-filter="All">Show all projects →</button></div>`}</div></section>
  <aside class="desk-rail resume-rail"><small>Continue here</small><h2>${esc(p.title)}</h2><p>${esc(p.stages[currentStage(p)].name)} phase</p><div class="resume-stats"><span><b>${steps.length}</b> Open steps</span><span><b>${progress(p)}%</b> Complete</span></div>${homeProjectButton(p,'Open canvas')}<h3>Upcoming actions</h3>${steps.slice(0,2).map(step=>`<p class="rail-step">${icon('chevron-right',14)} ${esc(step.name)}</p>`).join('')||'<p>All steps complete.</p>'}</aside></div>`;
}
function organizerHome(p){
  const step=openSteps(p)[0], others=state.projects.filter(item=>item!==p);
  return `<div class="desk-columns gentle"><section class="feature-panel return-panel"><small>Return here · ${esc(p.stages[currentStage(p)].name)}</small><h2>${esc(p.title)}</h2><p>${esc(p.description)}</p><div class="return-buttons">${homeProjectButton(p,'Continue gently')}<button class="quiet-action" data-guidance="${esc(p.id)}">View guidance</button></div></section>
    <aside class="one-step">${icon('compass',26)}<small>One small step</small><h2>${esc(step?.name||'Take a look back')}</h2><p>${step?'You can leave the rest for later.':'Your steps are complete. Revisit the canvas whenever you like.'}</p></aside></div>
    <h2 class="desk-heading">Waiting softly</h2>${homeProjectList(others)}`;
}
const homeLayouts={
  lightning:['Build momentum','Pick a step and get moving.',lightningHome],
  deep:['Your reading desk','Pick up the thread of your last session.',deepHome],
  branching:['Idea threads','See where your ideas connect.',branchingHome],
  visual:['Workspace overview','See your projects, their progress and what comes next.',visualHome],
  organizer:['Welcome back, Samira','Start in one place. The rest can wait.',organizerHome]
};
home=function(){
  const [title,subtitle,layout]=homeLayouts[state.archetype];
  return shell(`<div class="page simple-home desk-home"><div class="home-title"><div><div class="desk-mode">${icon(homeStyles[state.archetype].icon,15)} ${esc(archetypes[state.archetype].name)}</div><h1>${title}</h1><p>${subtitle}</p></div>${button(icon('plus',16)+' New project','new-project','primary')}</div>${layout(project(studio.lastProject))}</div>`,'Home');
};
thoughts=function(){
  const visible=state.thoughts.filter(t=>inboxFilter==='All'||(inboxFilter==='Linked'?t.moved:!t.moved));
  const filter=['Inbox','Linked','All'].map(k=>`<button data-idea-filter="${k}" class="${inboxFilter===k?'active':''}">${k}</button>`).join('');
  const cards=visible.map(t=>`<article class="idea-entry"><small>${esc(t.date)} · ${esc(t.tag)}</small><p>${esc(t.text)}</p>${t.project?`<button class="link-button" data-linked-idea="${esc(t.id)}">Open in ${esc(project(t.project).title)} ↗</button>`:`<button class="button soft" data-idea-target="${esc(t.id)}">${icon('folder-open',15)} Add to canvas</button>`}</article>`).join('');
  return shell(`<div class="page ideas-page"><h1>Ideas</h1>${ideaComposer()}<div class="segmented inbox-tabs">${filter}</div><div class="idea-feed">${cards||'<p class="muted">No ideas here yet.</p>'}</div></div>`,'Ideas');
};
stylePage=function(){
  const a=archetypes[state.archetype];
  return shell(`<div class="page modes-page"><div class="home-title"><h1>Your cognitive blueprint</h1>${button('Take the work style setup','retake')}</div><p class="muted">Choose what greets you when you open Home.</p><div class="mode-layout"><div class="mode-choices">${Object.entries(archetypes).map(([key,v])=>`<button class="mode-choice" data-select-mode="${key}" aria-pressed="${key===state.archetype}">${icon(homeStyles[key].icon,20)}<span>${esc(v.name)}</span>${key===state.archetype?icon('check',16):''}</button>`).join('')}</div><section class="mode-preview"><span class="label-line">${icon(homeStyles[state.archetype].icon,18)} Active mode</span><h2>${esc(a.name)}</h2><p>${esc(homeStyles[state.archetype].detail)}</p><button class="button primary" data-route="home">See my Home →</button></section></div></div>`,'Modes');
};
