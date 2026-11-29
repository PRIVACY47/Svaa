// Simulated assistant, ported from legacy/project-assistant.js.
import { currentStage, shorten } from './project';
import type { Project, SourceRef } from './types';

export interface Answer { role: 'ai'; text: string; refs: SourceRef[] }

export function readNotebook(p: Project) {
  const cards=p.stages.flatMap((stage,i)=>(p.nodes[i]||[]).map(node=>({
    ...node, stage:stage.name, index:i,
    ref:{project:p.id,tab:'canvas' as const,index:i,id:node.id,label:stage.name+' / '+node.title}
  })));
  const decisions:{text:string;ref:SourceRef}[]=[];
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
  const files:{name:string;place:string;ref:SourceRef}[]=cards.filter(c=>['file','image'].includes(c.type)).map(c=>({name:c.title,place:c.stage+' canvas',ref:c.ref}));
  p.files.forEach(([name],index)=>{
    if(!files.some(f=>f.name.toLowerCase()===name.toLowerCase()))
      files.push({name,place:'Project library',ref:{project:p.id,tab:'library',index,label:'Library / '+name}});
  });
  const stage=p.stages[currentStage(p)];
  const open=p.steps.filter(step=>!step.done);
  const next=open.find(step=>step.stage===stage.name)||open[0];
  const stepRef:SourceRef={project:p.id,tab:'steps',label:next?'Steps / '+next.stage:'Project steps',name:next?.name};
  const list=cards.find(card=>card.type==='list'&&card.content.split('\n').some((line,i)=>line.trim()&&!card.ticks?.[i]));
  const remaining=list?.content.split('\n').find((line,i)=>line.trim()&&!list.ticks?.[i]);
  const action=next?{text:next.name,place:next.stage,ref:stepRef}:remaining?{text:remaining,place:list!.stage,ref:list!.ref}:null;
  const origin=cards.find(c=>c.title==='Starting context');
  return {cards,decisions,files,action,stage,origin};
}

export function locateFiles<T extends {name:string}>(question:string,files:T[]) {
  const q=question.toLowerCase();
  const exact=files.filter(f=>q.includes(f.name.toLowerCase()));
  if(exact.length)return exact;
  const terms=q.replace(/[^\p{L}\p{N}]+/gu,' ').split(' ').filter(word=>word.length>1&&
    !'where is are was were the please find can could you show me my our all any of for this that in on saved stored has have do we did put locate what which file files reference references attachment attachments document documents project library uploaded upload looking named called notebook'.split(' ').includes(word));
  if(!terms.length)return files;
  return files.filter(f=>terms.every(t=>f.name.toLowerCase().includes(t)));
}
export function projectAnswer(p:Project,question:string):Answer {
  const book=readNotebook(p),q=question.toLowerCase();
  const answer=(text:string,refs:(SourceRef|undefined)[]=[]):Answer=>({role:'ai',text,refs:refs.filter((r):r is SourceRef=>!!r)});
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
      [book.origin?.ref,book.decisions.at(-1)?.ref,book.action?.ref]);
  }
  const match=book.cards.find(c=>q.includes(c.title.toLowerCase()));
  return match?answer(match.content||match.title,[match.ref]):answer('I can look up recorded decisions, locate attachments by filename, suggest the next open step, or prepare a teammate recap for '+p.title+'.');
}
