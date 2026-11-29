const homeStyles = {
  lightning: {icon:'workflow', title:'One step in front of you', detail:'Your first open action sits at the top, with its project one click away.'},
  deep: {icon:'notebook-pen', title:'Your session, ready to resume', detail:'Your current stage and its working notes come first, so you can recover the context.'},
  branching: {icon:'git-branch', title:'Threads across your projects', detail:'Linked ideas are grouped under their projects. Unplaced ideas sit beside them.'},
  visual: {icon:'network', title:'Your projects at a glance', detail:'Compare project progress, filter by status and return to your last canvas.'},
  organizer: {icon:'inbox', title:'One small step', detail:'Resume one project, with one gentle suggestion. Everything else waits below.'}
};

function rankedStyle() {
  const scores = {lightning:0,deep:0,branching:0,visual:0,organizer:0};
  state.answers.forEach((choice,index) => {
    const style = questions[index][2][choice];
    scores[style] += index === 6 && [0,3].includes(choice) ? 1 : 2;
    const secondary = {'0:3':'lightning','3:0':'lightning','6:0':'visual','7:0':'branching'}[index+':'+choice];
    if (secondary) scores[secondary]++;
  });
  const best = Math.max(...Object.values(scores));
  const leaders = Object.keys(scores).filter(key=>scores[key]===best);
  return leaders.length===1 ? leaders[0] : 'organizer';
}

function setupResult() {
  state.setupResult=rankedStyle();
  render();
}

function thoughtComposer() {
  return `<form class="thought-composer" id="shape-thought"><label for="rough-thought">What would you like to work on?</label>
    <textarea id="rough-thought" required placeholder="I have interview notes, a half-written newsletter, and a launch coming up. I want to…">${esc(state.roughThought||'')}</textarea>
    <div class="composer-actions"><button type="button" class="link-button" data-example>Try a sample thought</button><button class="button primary" type="submit">Suggest project stages →</button></div></form>`;
}

function dashboardModule(style,p,preview=false) {
  const design=homeStyles[style], i=currentStage(p), stage=p.stages[i];
  const nodes=p.nodes[i]||[], open=p.steps.find(s=>!s.done);
  const link=(title,destination)=>preview?'':`<button class="button soft" data-route="${destination}">${title} →</button>`;
  const heading=`<div class="module-label">${icon(design.icon,17)} ${design.title}</div>`;
  let contents;
  if(style==='lightning') {
    contents=`<div class="momentum-step"><span class="step-mark">${icon('check',22)}</span><div><small>${esc(p.title)} · ${esc(open?.stage||stage.name)}</small><h3>${esc(open?.name||p.next)}</h3></div></div>${link('See this step',projectPath(p,'steps'))}`;
  } else if(style==='deep') {
    contents=`<h3>${esc(p.title)}</h3><small>${esc(stage.name)} · Session context</small><p>${esc(nodes[0]?.content||p.summary)}</p>${link('Resume this canvas',projectPath(p))}`;
  } else if(style==='branching') {
    const threads=[['aster','Client work'],['fieldnotes','Writing']].map(([id,tag])=>{
      const target=project(id),thought=state.thoughts.find(t=>!t.moved&&t.tag===tag);
      return thought?`<div class="connected-row"><div><small>Saved thought</small><p>${esc(thought.text)}</p></div><span>↔</span><strong>${esc(target.title)}</strong></div>`:'';
    }).join('');
    contents=(threads||'<p>Capture a thought to start a new thread.</p>')+link('Review thought inbox','thoughts');
  } else if(style==='visual') {
    contents=`<strong>${esc(p.title)}</strong><p>${esc(stage.name)} · ${progress(p)}% complete</p><progress value="${progress(p)}" max="100" aria-label="Project progress"></progress>`;
  } else {
    contents=`<small>Return here</small><h3>${esc(p.title)}</h3><p>${esc(open?.name||'Revisit your notes')}</p>`;
  }
  return `<section class="adaptive-module mode-${style}">${heading}${contents}</section>`;
}

function personalHome(p,standard) {
  const style=state.archetype;
  const compare=`<div class="dashboard-switch"><div><span class="eyebrow">Workspace setup</span><h2>Your dashboard</h2></div>
    <div class="segmented" aria-label="Compare dashboard layouts"><button data-comparison="before" aria-pressed="${!!state.homeComparison}" class="${state.homeComparison?'active':''}">Before setup</button>
    <button data-comparison="after" aria-pressed="${!state.homeComparison}" class="${state.homeComparison?'':'active'}">${esc(archetypes[style].name)}</button></div></div>`;
  if(state.homeComparison)return compare+standard;
  return compare+dashboardModule(style,p)+(style==='organizer'?'':thoughtComposer());
}

function setupPage() {
  const i=state.setupIndex,q=questions[i],selected=state.answers[i],result=state.setupResult;
  const tentative=result||(state.answers.some(a=>a!==undefined)?rankedStyle():null);
  const p=project(studio.lastProject);
  const side=tentative?dashboardModule(tentative,p,true):`<section class="before-sample"><span class="module-label">${icon('house')} Standard home</span><h3>Project notebooks</h3>${state.projects.slice(0,3).map(p=>'<div>'+icon('folder-open',16)+esc(p.title)+'</div>').join('')}</section>`;
  const preview=`<aside class="setup-preview"><div class="preview-caption"><i></i>${result?'Your dashboard preview':'Live dashboard preview'}</div>${side}<p aria-live="polite">${tentative?esc(homeStyles[tentative].detail):'Choose an answer to see which part of your workspace moves forward.'}</p></aside>`;
  let form;
  if(result) {
    const evidence=state.answers.map((choice,n)=>questions[n][2][choice]===result?questions[n][1][choice]:null).filter(Boolean).slice(0,2);
    form=`<div class="eyebrow">Your work style</div><h1>${esc(archetypes[result].name)}</h1><p>${esc(homeStyles[result].detail)}</p>
    ${evidence.length?'<h3 class="evidence-label">What you told us</h3>'+evidence.map(a=>'<blockquote>“'+esc(a)+'”</blockquote>').join(''):'<p>Your answers span several styles. We suggest starting with a simple capture space.</p>'}
    <div class="setup-buttons">${button('Open my dashboard →','finish-setup','primary large')}<button class="link-button" data-review-answers>Review my answers</button></div>`;
  } else {
    form=`<div class="row between"><span class="eyebrow">Work style setup</span><small>Question ${i+1} of ${questions.length}</small></div>
    <progress max="10" value="${i+1}" aria-label="Question progress"></progress><h1>${esc(q[0])}</h1>
    <div class="options">${q[1].map((answer,n)=>`<button class="answer ${selected===n?'selected':''}" aria-pressed="${selected===n}" data-action="answer" data-index="${n}"><b>${'ABCD'[n]}</b>${esc(answer)}</button>`).join('')}</div>
    <div class="row between"><button class="button" data-action="previous-answer" ${i===0?'disabled':''}>← Back</button><button class="button primary" data-action="next-answer" ${selected===undefined?'disabled':''}>${i===9?'See my result →':'Continue →'}</button></div>`;
  }
  return `<main class="guided-setup"><header><div class="wordmark">${brand}</div><div class="appearance-tools"><button class="link-button" data-action="skip-setup">Skip to workspace →</button></div></header>
  <div class="setup-grid"><section class="setup-form">${form}</section>${preview}</div></main>`;
}

document.addEventListener('input',event=>{
  if(event.target.id==='rough-thought')state.roughThought=event.target.value;
});
document.addEventListener('click',event=>{
  const control=event.target.closest('button');
  if(!control)return;
  if(control.hasAttribute('data-comparison')){
    state.homeComparison=control.dataset.comparison==='before';render();
  }else if(control.hasAttribute('data-review-answers')){
    state.setupResult=null;state.setupIndex=0;render();
  }else if(control.hasAttribute('data-example')){
    const field=document.querySelector('#rough-thought');
    if(field.value.trim()){field.focus();toast('Your thought is already here');return;}
    state.roughThought='Start a founder newsletter. I have three interview recordings, a pile of quotes, and a few rough openings. Need to pick one angle, draft an issue, and share it with the interviewees.';
    field.value=state.roughThought;field.focus();
  }else if(control.hasAttribute('data-shift')){
    const inputs=[...document.querySelectorAll('.stage-name')],from=Number(control.dataset.index),to=from+Number(control.dataset.shift);
    if(to<0||to>=inputs.length)return;
    const labels=inputs.map(input=>input.value);
    [labels[to],labels[from]]=[labels[from],labels[to]];
    state.draft.stages=labels;state.draft.name=document.querySelector('#proposal-name').value;
    renderOverlay();document.querySelectorAll('.stage-name')[to]?.focus();
  }
});
document.addEventListener('submit',event=>{
  if(event.target.id!=='shape-thought')return;
  event.preventDefault();
  const context=document.querySelector('#rough-thought').value.trim();
  if(!context){document.querySelector('#rough-thought').focus();return;}
  startBuilder(null,context);
});
