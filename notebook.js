function activeBook(){
 const p=currentProject(),i=stageIndexFor(p);
 return {p,i,...notebookData(p,i)};
}
function redrawThreads(){
 const board=document.querySelector('.notebook .threads');
 if(board)board.innerHTML=paths(activeBook());
}
function pointOnBoard(e){
 const bounds=document.querySelector('.notebook .board-plane').getBoundingClientRect();
 return [Math.max(0,Math.round((e.clientX-bounds.left)/studio.zoom)),Math.max(0,Math.round((e.clientY-bounds.top)/studio.zoom))];
}
function refreshBook(){
 const board=document.querySelector('.notebook .board-scroll');
 const pos=board?[board.scrollLeft,board.scrollTop]:[0,0];
 render();
 document.querySelector('.notebook .board-scroll')?.scrollTo(...pos);
}
function chooseTool(tool){
 if(tool==='erase-ink'){activeBook().ink.pop();redrawThreads();return;}
 if(tool==='attach'){document.querySelector('#notebook-files').click();return;}
 if(['note','idea','list','link'].includes(tool)){
  state.newNodeType=tool;state.editNode=null;openModal('add-node');return;
 }
 studio.mode=tool;studio.first=null;studio.list=false;refreshBook();
 if(tool==='connect')toast('Select two cards to connect them');
}
function completeConnection(id){
 if(!studio.first){studio.first=id;document.querySelector('[data-piece="'+id+'"]').classList.add('link-start');toast('Choose the other card');return;}
 const {edges}=activeBook(),start=studio.first;
 if(id!==start&&!edges.some(e=>e.includes(start)&&e.includes(id)))edges.push([start,id]);
 studio.first=null;studio.mode='select';refreshBook();
}
function previewAttachment(file){
 const {p,i,nodes}=activeBook(),k=nodes.length;
 const image=/^image\/(png|jpeg|gif|webp)$/.test(file.type);
 const card={id:uid(),type:image?'image':'file',title:file.name,content:Math.max(1,Math.round(file.size/1024))+' KB · Local reference',x:65+(k%3)*305,y:65+Math.floor(k/3)*175};
 nodes.push(card);p.files.unshift([file.name,card.content,'You · Just now']);
 if(image)card.preview=URL.createObjectURL(file);
 p.activity.unshift(['You attached '+file.name+' to '+p.stages[i].name,'Just now']);
}
document.addEventListener('keydown',e=>{
 const card=e.target.closest('.notebook [data-piece]');
 if(!card||e.target.closest('button,input,label')||e.key!=='Enter'||!card.closest('.board-plane'))return;
 if(studio.mode==='connect')completeConnection(card.dataset.piece);
 else card.querySelector('header button').click();
});
document.addEventListener('change',e=>{
 if(e.target.id!=='notebook-files')return;
 for(const file of e.target.files)previewAttachment(file);
 refreshBook();toast('Added to canvas and library');
});
document.addEventListener('dragover',e=>{if(e.target.closest('.notebook'))e.preventDefault()});
document.addEventListener('drop',e=>{
 if(!e.target.closest('.notebook'))return;
 e.preventDefault();for(const file of e.dataTransfer.files)previewAttachment(file);
 refreshBook();
});
document.addEventListener('pointerdown',e=>{
 const board=e.target.closest('.notebook .board-scroll');
 if(!board||e.target.closest('button,input,label')||e.button!==0)return;
 const {nodes,ink}=activeBook(),card=e.target.closest('[data-piece]');
 if(studio.mode==='connect'){if(card)completeConnection(card.dataset.piece);return;}
 const pos=pointOnBoard(e), base={x:e.clientX,y:e.clientY,pointer:e.pointerId,board};
 if(studio.mode==='draw'){ink.push([pos]);studio.gesture={...base,type:'draw',points:ink.at(-1)};}
 else if(card&&studio.mode==='select'){
  const n=nodes.find(n=>n.id===card.dataset.piece);studio.gesture={...base,type:'move',n,card,left:n.x,top:n.y};card.classList.add('moving');
 }else {if(e.pointerType==='touch'&&studio.mode!=='pan')return;studio.gesture={...base,type:'pan',left:board.scrollLeft,top:board.scrollTop};}
 board.setPointerCapture(e.pointerId);e.preventDefault();
});
document.addEventListener('pointermove',e=>{
 const g=studio.gesture;if(!g||g.pointer!==e.pointerId)return;
 if(g.type==='draw'){g.points.push(pointOnBoard(e));redrawThreads();}
 if(g.type==='pan'){g.board.scrollLeft=g.left+g.x-e.clientX;g.board.scrollTop=g.top+g.y-e.clientY;}
 if(g.type==='move'){
  g.n.x=Math.max(0,Math.round(g.left+(e.clientX-g.x)/studio.zoom));g.n.y=Math.max(0,Math.round(g.top+(e.clientY-g.y)/studio.zoom));
  g.card.style.left=g.n.x+'px';g.card.style.top=g.n.y+'px';redrawThreads();
 }
});
function endGesture(){const g=studio.gesture;if(!g)return;studio.gesture=null;if(g.type==='move'){g.card.classList.remove('moving');refreshBook();}}
document.addEventListener('pointerup',endGesture);document.addEventListener('pointercancel',endGesture);
function editStages(){
 const {p}=activeBook();state.modal='stage-settings';
 document.querySelector('#overlay-root').innerHTML=modalFrame('Project stages','<div id="stage-settings">'+p.stages.map((s,i)=>'<label class="field"><span>Stage '+(i+1)+'</span><input class="input stage-edit" value="'+esc(s.name)+'"></label>').join('')+'</div><button class="link-button" data-local="append-stage">+ Add stage</button>','<span></span><button class="button primary" data-local="save-stages">Save stages</button>');
}
document.addEventListener('click',e=>{
 const target=e.target.closest('button');if(!target)return;
 if(target.hasAttribute('data-tick')){
  const card=activeBook().nodes.find(n=>n.id===target.closest('[data-piece]').dataset.piece);
  card.ticks??={};card.ticks[target.dataset.tick]=!card.ticks[target.dataset.tick];refreshBook();return;
 }
 if(target.dataset.tool){chooseTool(target.dataset.tool);return;}
 if(target.dataset.view){studio.list=target.dataset.view==='outline';refreshBook();return;}
 if(target.dataset.zoom){const v=target.dataset.zoom;studio.zoom=v==='fit'?Math.max(.32,Math.min(1,document.querySelector('.notebook').clientWidth/(document.querySelector('.notebook .board-plane')?.offsetWidth||975))):Math.max(.35,Math.min(1.75,studio.zoom+Number(v)));refreshBook();return;}
 if(target.dataset.action==='manage-stages'){editStages();return;}
 if(target.dataset.local==='append-stage'){
  document.querySelector('#stage-settings').insertAdjacentHTML('beforeend','<label class="field"><span>New stage</span><input class="input stage-edit" placeholder="Stage name"></label>');document.querySelector('.field:last-child .stage-edit')?.focus();
 }
 if(target.dataset.local==='save-stages'){
  const names=[...document.querySelectorAll('.stage-edit')].map(e=>e.value.trim());
  if(names.some(n=>!n)||new Set(names).size!==names.length){toast('Give each stage a distinct name');return;}
  const {p}=activeBook(),old=p.stages;
  for(const step of p.steps){const i=old.findIndex(s=>s.name===step.stage);if(i>=0)step.stage=names[i];}
  p.stages=names.map((name,i)=>({name,state:old[i]?.state||'Later'}));closeOverlay();render();toast('Stages updated');
 }
});
const originalRender=render;
render=function(){
 originalRender();
 document.querySelectorAll('.brand').forEach(el=>{el.classList.add('wordmark');el.innerHTML=brand;});
 document.querySelectorAll('.ai-mark').forEach(el=>{el.innerHTML='<img src="assets/svaa.png" alt="Svaa">';});
 const share=document.querySelector('.studio-home .preview-plane');if(share)share.style.pointerEvents='none';
};
render();

