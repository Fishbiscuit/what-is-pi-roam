import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {applyLayout,duplicate,fonts,id,newSlide,object} from './model.mjs';
import Canvas from './Canvas.tsx';
import Icon from './Icon.tsx';
import {bar,Menu} from './Menus.tsx';
import Show from './Show.tsx';
import s from './editor.module.css';

function download(deck){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(deck,null,2)],{type:'application/json'}));
  a.download=(deck.title||'Slides')+'.json'; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function Rulers({zoom,selected,editing}){
  const ref=useRef<HTMLDivElement>(null);
  const [inch,resize]=useState(90);
  useLayoutEffect(()=>{
    const parent=ref.current.parentElement;
    const observer=new ResizeObserver(([r])=>resize(Math.min(r.contentRect.width/10,r.contentRect.height/5.625)*zoom));
    observer.observe(parent);
    return ()=>observer.disconnect();
  },[zoom]);
  const ticks=n=>Array.from({length:n},(_,i)=><i key={i} style={{width:inch}}>{i||''}</i>);
  return <div className={s.rulers} ref={ref} aria-hidden="true">
    <div className={s.horizontal} style={{width:inch*10}}>{ticks(10)}
      {editing&&selected&&[selected.x+7.2,selected.x+selected.w-7.2].map((x,i)=><b key={i} style={{left:x*inch/72}}/>)}</div>
    <div className={s.vertical} style={{width:inch*5.625}}>{ticks(6)}</div></div>;
}
type SlideStructureActions = {
  create?: (layout: string) => void;
  reorder?: (ids: string[], expectedIds: string[]) => void;
};
const localStructure: SlideStructureActions = {};

export default function Editor({deck,writable,status,initial,navigation,agent,proposal,resolve,save,retry,reload,select,
    activeSlideId,allowStructure=true,onAskPi,structureActions=localStructure,trackRange=false}){
  const root=useRef<HTMLDivElement>(null),title=useRef<HTMLInputElement>(null),file=useRef<HTMLInputElement>(null);
  const [localPage,setPage]=useState(initial?.slideId||deck.slides[0].id);
  const active=activeSlideId??localPage, structure=writable&&allowStructure;
  const canCreate=writable&&(structure||!!structureActions.create);
  const canReorder=writable&&(structure||!!structureActions.reorder);
  const [selected,setObject]=useState(initial?.objectId??null),[editing,edit]=useState(!!initial?.range);
  const [tool,choose]=useState<any>('select'),[popup,open]=useState<any>(),[showing,present]=useState<any>();
  const [notes,setNotes]=useState(true),[height,setHeight]=useState(25),[ruler,toggleRuler]=useState(true);
  const [strip,toggleStrip]=useState(true),[grid,toggleGrid]=useState(false),[rail,toggleRail]=useState(true);
  const [compact,collapse]=useState(false),[zoom,magnify]=useState(1),[hint,setHint]=useState(''),[suggestion,suggest]=useState(true);
  const [clip,copy]=useState<any>(),[paint,setPaint]=useState<any>();
  const undo=useRef<any[]>([]),redo=useRef<any[]>([]),last=useRef({key:'',time:0});
  const reorderDrag=useRef<string[]|undefined>(undefined);
  const {slides}=deck;
  const latest=useRef(deck);latest.current=deck;
  const index=Math.max(0,slides.findIndex(p=>p.id===active)),slide=slides[index];
  const target=slide.objects.find(o=>o.id===selected);
  useLayoutEffect(()=>{
    const field=root.current?.querySelector<HTMLTextAreaElement>('textarea[data-object-text]');
    if(!field||!initial?.range||!target)return;
    const offset=i=>target.text.slice(0,i).replace(/\r\n?/g,'\n').length;
    field.setSelectionRange(offset(initial.range.start),offset(initial.range.end));
  },[]);
  const close=()=>open(null);
  const show=(name,x=16,y=103)=>open({name,x,y});
  function menu(name,e){
    const pos=e.currentTarget.getBoundingClientRect(),base=root.current.getBoundingClientRect();
    if(popup?.name===name)close();else show(name,pos.x-base.x,pos.bottom-base.y);
  }
  useEffect(()=>{
    if(!hint)return;
    const t=setTimeout(()=>setHint(''),4000);return ()=>clearTimeout(t);
  },[hint]);
  useEffect(()=>{root.current?.querySelector('[data-slide-index="'+index+'"]')?.scrollIntoView({block:'nearest',inline:'nearest'})},[slide.id,grid]);
  function point(page,oid=null,text=false){
    if(active!==page.id||selected!==oid||(trackRange&&editing&&!text)){
      if(select(page.id,oid)===false)return;
      last.current.key='';
    }
    setPage(page.id);setObject(oid);edit(text);choose('select');close();
  }
  function pick(oid,text=false){
    point(slide,oid,text);
    if(paint&&oid){change(oid,paint);setPaint(null)}
  }
  function go(i){
    if(slides[i]){point(slides[i]);toggleGrid(false)}
  }
  function mark(){return {deck,active:slide.id,selected}}
  function commit(next,key=''){
    if(!writable||next===deck)return;
    if(JSON.stringify(next).length>1000000){setHint('This presentation is too large to save. Use a smaller image.');return}
    const now=performance.now();
    if(!key||key!==last.current.key||now-last.current.time>850){
      undo.current.push(mark());if(undo.current.length>80)undo.current.shift();
    }
    last.current={key,time:now};redo.current=[];
    save(next);
  }
  function travel(from,to){
    if(!writable||!from.length)return;
    to.push(mark());const m=from.pop();last.current.key='';
    save(m.deck);point(m.deck.slides.find(p=>p.id===m.active)||m.deck.slides[0],m.selected);
  }
  function pages(next){commit({...deck,slides:next})}
  function patch(changes,key=''){commit({...deck,slides:slides.map(p=>p.id===slide.id?{...p,...changes}:p)},key)}
  function change(oid,props,key=''){patch({objects:slide.objects.map(o=>o.id===oid?{...o,...props}:o)},key)}
  function style(props){if(target)change(target.id,props)}
  function add(page){
    if(!structure)return;
    const next=[...slides];next.splice(index+1,0,page);pages(next);point(page);toggleGrid(false);
  }
  function create(layout:string){
    if(structureActions.create){close();structureActions.create(layout);}
    else add(newSlide(layout));
  }
  function remove(){
    if(!structure||slides.length===1)return;
    const next=slides.filter(p=>p!==slide);pages(next);point(next[Math.min(index,next.length-1)]);
  }
  function move(i,j){
    if(!canReorder||i===j||!slides[j]||!slides[i])return;
    const next=[...slides];next.splice(j,0,...next.splice(i,1));
    if(structureActions.reorder){
      close();structureActions.reorder(next.map(page=>page.id),slides.map(page=>page.id));return;
    }
    pages(next);point(slides[i]);
  }
  function startReorder(e:React.DragEvent,index:number){
    if(!canReorder)return;
    reorderDrag.current=structureActions.reorder ? slides.map(page=>page.id) : undefined;
    e.dataTransfer.setData('application/x-slide',String(index));
  }
  function dropReorder(e:React.DragEvent,index:number){
    e.preventDefault();
    const source=e.dataTransfer.getData('application/x-slide');
    if(source===''||!canReorder)return;
    if(structureActions.reorder){
      const order=reorderDrag.current;
      reorderDrag.current=undefined;
      if(!order||order.length!==slides.length||slides.some((page,i)=>page.id!==order[i])){
        setHint('The slide order changed. Try moving it again.');return;
      }
    }
    move(+source,index);
  }
  function order(to){
    const objects=slide.objects.filter(o=>o!==target);
    objects.splice(Math.max(0,to),0,target);patch({objects});
  }
  function put(o,text=false){patch({objects:[...slide.objects,o]});pick(o.id,text)}
  function insert(kind,x?,y?,w?,h?,rotation?){put(object(kind,x,y,w,h,rotation),kind==='text')}
  function insertTool(kind){pick(null);if(root.current.clientWidth<680)insert(kind);else choose(kind)}
  function discard(){if(target){patch({objects:slide.objects.filter(o=>o!==target)});pick(null)}else remove()}
  function paste(item){if(item?.objects)add(duplicate(item));else if(item)put({...item,id:id(),x:item.x+8,y:item.y+8})}
  function textRange(field){
    if(!field||!target||field.selectionEnd<=field.selectionStart)return;
    // A textarea normalizes CRLF on display. Store offsets in the original text.
    const offset=i=>{
      const text=target.text;
      if(field.value===text)return i;
      let j=0;
      while(i-->0&&j<text.length)j+=text.startsWith('\r\n',j)?2:1;
      return j;
    };
    return {start:offset(field.selectionStart),end:offset(field.selectionEnd)};
  }
  function askPi(){
    if(!trackRange&&onAskPi){onAskPi(target);return}
    if(onAskPi){
      const field=root.current?.querySelector<HTMLTextAreaElement>('textarea[data-object-text]');
      const message=onAskPi(target,slide.id,textRange(field));
      setHint(message||'');
      return;
    }
    if(!agent){setHint('Pi can’t read this selection yet. Check that your edits are saved and this chat has access.');return}
    const dock=root.current.closest('[data-dock]');
    if(dock?.getAttribute('data-mode')==='hidden')dock.querySelector<HTMLButtonElement>('[data-dock-action="summon"]')?.click();
    else if(dock?.hasAttribute('data-mobile')&&dock.getAttribute('data-mode')==='compact')dock.querySelector<HTMLButtonElement>('[data-dock-action="expand"]')?.click();
    requestAnimationFrame(()=>dock?.querySelector<HTMLElement>('[contenteditable="true"][aria-label="Message"]')?.focus());
    setHint(target?'Ask Pi to revise the selected text.':'');
  }
  function refine(){
    if(!target||['image','line'].includes(target.kind)||!target.text){setHint('Select a text box to ask Pi for a revision.');return}
    askPi();
  }
  function reset(){style({font:'Arial',color:target.role&&target.role!=='title'?'#595959':'#000000',bold:false,italic:false,underline:false,spacing:undefined})}
  async function decide(apply){
    const before=mark(),result=await resolve(apply);
    if(result&&apply){undo.current.push(before);redo.current=[];last.current.key='';edit(false);if(proposal.range)setObject(null)}
    if(result===null)setHint('This suggestion is no longer available. Check the source and ask Pi again.');
  }
  function toggle(k){style({[k]:!target[k]})}
  function step(n){style({size:Math.max(1,Math.min(400,target.size+n))})}
  function nextObject(dir=1){
    const n=slide.objects.length;
    if(n)pick(slide.objects[(slide.objects.indexOf(target)+n+dir)%n].id);
  }
  function theme(background,title,body,font){
    if(!structure)return;
    pages(slides.map(page=>({...page,background,objects:page.objects.map(o=>o.role?{
      ...o,font,color:o.role==='title'?title:body
    }:o)})));
  }
  const actions:any={
    'Ask Pi':askPi,'Keyboard shortcuts':()=>show('Keyboard shortcuts'),'About Slides':()=>show('About Slides'),
    'Search the menus':()=>show('Search the menus'),'Version history':()=>show('Version history'),
    'Show filmstrip':()=>toggleStrip(!strip),'Show ruler':()=>toggleRuler(!ruler),'Show speaker notes':()=>setNotes(!notes),
    'Hide menus':()=>collapse(!compact),'Grid view':()=>toggleGrid(!grid),
    Slideshow:()=>present({start:index}),'Start from beginning':()=>present({start:0}),'Presenter view':()=>present({start:index,presenter:true}),
    Download:()=>download(deck),Copy:()=>copy(target||slide),'Select next object':()=>nextObject(),
    Fit:()=>magnify(1),...Object.fromEntries([50,75,100,125,150,200].map(z=>[z+'%',()=>magnify(z/100)])),
    ...writable&&{
      Rename:structure&&(()=>{collapse(false);requestAnimationFrame(()=>title.current?.select())}),
      Undo:undo.current.length?()=>travel(undo.current,redo.current):null,Redo:redo.current.length?()=>travel(redo.current,undo.current):null,
      Cut:(target||structure)&&(()=>{copy(target||slide);discard()}),Paste:clip&&(structure||!clip.objects)&&(()=>paste(clip)),
      Delete:(target||structure)&&discard,Duplicate:(target||structure)&&(()=>paste(target||slide)),
      'New slide':canCreate&&(()=>create(slide.layout==='Title slide'?'Title and body':slide.layout)),
      'Create a slide':canCreate&&create,Templates:canCreate&&(()=>show('Create a slide')),
      'Text box':()=>insertTool('text'),Rectangle:()=>insertTool('rect'),Ellipse:()=>insertTool('ellipse'),'Straight line':()=>insertTool('line'),
      'Upload from computer':()=>file.current?.click(),
      'Duplicate slide':structure&&(()=>add(duplicate(slide))),'Delete slide':structure&&slides.length>1&&remove,'Skip slide':()=>patch({skip:!slide.skip}),
      'Move up':canReorder&&index>0&&(()=>move(index,index-1)),'Move down':canReorder&&index<slides.length-1&&(()=>move(index,index+1)),
      'Move to beginning':canReorder&&(()=>move(index,0)),'Move to end':canReorder&&(()=>move(index,slides.length-1)),
      'Change background':background=>patch({background}),
      'Apply layout':layout=>{patch(applyLayout(slide,layout));pick(null)},
      Transition:()=>show('Transition'),...Object.fromEntries(['None','Fade','Slide from right'].map(transition=>[transition,()=>patch({transition})])),
      'Change theme':structure&&(()=>show('Theme')),
      'Simple light':()=>theme('#ffffff','#000000','#595959','Arial'),
      'Simple dark':()=>theme('#202124','#ffffff','#e8eaed','Arial'),
      'Paper':()=>theme('#f9f5eb','#4c3928','#583f2a','Georgia'),
      'Marine':()=>theme('#e6f4ff','#053664','#174665','Verdana'),
      ...target&&{
        Bold:()=>toggle('bold'),Italic:()=>toggle('italic'),Underline:()=>toggle('underline'),
        'Fill color':fill=>style({fill}),'Border color':stroke=>style({stroke}),'Text color':color=>style({color}),
        'Increase font size':()=>step(1),'Decrease font size':()=>step(-1),'Clear formatting':reset,'Format options':style,
        'Bring to front':()=>order(slide.objects.length),'Send to back':()=>order(0),'Bring forward':()=>order(slide.objects.indexOf(target)+1),'Send backward':()=>order(slide.objects.indexOf(target)-1),
        Horizontally:()=>style({x:(720-target.w)/2}),Vertically:()=>style({y:(405-target.h)/2}),
        'Rotate clockwise 90°':()=>style({rotation:(target.rotation+90)%360}),'Rotate counterclockwise 90°':()=>style({rotation:(target.rotation-90)%360}),'Reset rotation':()=>style({rotation:0}),
        ...Object.fromEntries(['Left','Center','Right','Top','Middle','Bottom'].map((v,i)=>[v,()=>style({[i<3?'align':'valign']:v.toLowerCase()})])),
        ...Object.fromEntries(['Single','1.15','1.5','Double'].map((v,i)=>[v,()=>style({spacing:[1,1.15,1.5,2][i]})])),
      },
    },
  };
  function keyboard(e){
    if(e.defaultPrevented||e.isComposing||showing)return;
    const cmd=e.metaKey||e.ctrlKey,k=e.key.toLowerCase(),input=e.target.matches('input,textarea,select');
    if(trackRange&&cmd&&e.shiftKey&&e.code==='Space'&&!e.altKey&&!e.repeat){
      e.preventDefault();e.stopPropagation();askPi();return;
    }
    if(k==='escape'){
      if(popup)close();else if(grid)toggleGrid(false);else if(editing)edit(false);else pick(null);
      e.preventDefault();return;
    }
    if(cmd&&k==='z')actions[e.shiftKey?'Redo':'Undo']?.();
    else if(cmd&&k==='y')actions.Redo?.();
    else if(cmd&&k==='m')actions['New slide']?.();
    else if(cmd&&target&&['b','i','u'].includes(k)&&e.target!==title.current&&!e.target.matches('[aria-label="Speaker notes"]'))toggle({b:'bold',i:'italic',u:'underline'}[k]);
    else if(input||popup)return;
    else if(cmd&&['d','c','v','x'].includes(k))actions[{d:'Duplicate',c:'Copy',v:'Paste',x:'Cut'}[k]]?.();
    else if(k==='delete'||k==='backspace')actions.Delete?.();
    else if(k==='tab'&&e.target.closest('[data-stage]'))nextObject(e.shiftKey?-1:1);
    else if(k==='enter'&&target&&!['image','line'].includes(target.kind))edit(true);
    else if(k.startsWith('arrow')){
      const d=['arrowleft','arrowup'].includes(k)?-1:1;
      if(target){const prop=['arrowleft','arrowright'].includes(k)?'x':'y';style({[prop]:target[prop]+d*(e.shiftKey?10:1)})}
      else if(cmd)move(index,index+d);else go(index+d);
    }else if(k==='f5')actions.Slideshow();else return;
    e.preventDefault();e.stopPropagation();
  }
  function button(name,glyph,fn=actions[name],pressed?,label?){
    const ask=trackRange&&name==='Ask Pi';
    return <button type="button" aria-label={name} title={ask?'Ask Pi (⌘ or Ctrl + Shift + Space)':name}
      aria-keyshortcuts={ask?'Meta+Shift+Space Control+Shift+Space':undefined} aria-pressed={pressed} disabled={!fn} onClick={fn||undefined}>
      {glyph&&<Icon name={glyph}/>}{label}</button>
  }
  const pop=name=>e=>menu(name,e);
  const context=(e,name)=>{e.preventDefault();const r=root.current.getBoundingClientRect();show(name,e.clientX-r.x,Math.min(e.clientY-r.y,Math.max(8,r.height-510)))};
  const problems=['Conflict','Not saved','Unavailable','Review expired'].includes(status);
  const color=(label,glyph)=>button(label,glyph,pop(label));
  return <div className={s.frame} ref={root} data-slides-editor="" data-save={status} data-agent-ready={agent} onKeyDown={keyboard} tabIndex={-1}
    onSelect={event=>{
      const field=event.target;
      if(trackRange&&target&&field instanceof HTMLTextAreaElement&&field.hasAttribute('data-object-text')){
        const range=textRange(field);
        if(range)select(slide.id,target.id,range);
      }
    }}>
    <input ref={file} hidden type="file" accept="image/png,image/jpeg" onChange={async e=>{
      const f=e.target.files?.[0];e.target.value='';if(!f)return;
      if(f.size>550000||!['image/png','image/jpeg'].includes(f.type)){setHint('Choose a PNG or JPEG under 550 KB.');return}
      const reader=new FileReader();
      reader.onload=()=>{const img=new Image();img.onload=()=>{
        const scale=Math.min(400/img.width,280/img.height,1),w=img.width*scale,h=img.height*scale;
        if(deck===latest.current)put({...object('image',(720-w)/2,(405-h)/2,w,h),src:reader.result,stroke:'transparent'});
        else setHint('The presentation changed. Choose the image again.');
      };img.onerror=()=>setHint('Image unavailable.');img.src=String(reader.result)};
      reader.readAsDataURL(f);
    }}/>
    {!compact&&<div className={s.header}>
      {navigation}<span className={s.badge}><Icon name="deck" size={34}/></span>
      <div className={s.identity}>
        <div className={s.name}><input aria-label="Presentation name" ref={title} value={deck.title} maxLength={255}
          readOnly={!structure} style={{width:Math.max(90,deck.title.length*9+14)}} onFocus={e=>e.target.select()}
          onChange={e=>commit({...deck,title:e.target.value},'title')} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/>
          {button('Star','star',null)}{button('Move','folder',null)}{button(status,'saved',()=>setHint(status))}
          {status!=='Saved in Pi'&&<small role="status">{status}</small>}</div>
        <div className={s.menubar}>{bar.map(name=><button key={name} data-menu={name} aria-expanded={popup?.name===name}
          onMouseEnter={e=>{if(bar.includes(popup?.name)&&popup.name!==name)menu(name,e)}} onClick={pop(name)}>{name}</button>)}</div>
      </div>
      <div className={s.actions}>
        {button('Version history','history')}{button('Comments','comment',null)}{button('Video call','video',null)}
        <div className={s.pair}>{button('Slideshow',null,actions.Slideshow,undefined,'Slideshow')}{button('Slideshow options','down',pop('Present'))}</div>
        <div className={s.share}>{button('Access','lock',pop('Access'),undefined,'Share')}{button('Sharing options','down',pop('Access'))}</div>
        {button('Ask Pi','spark',askPi,undefined,trackRange&&onAskPi?<span className={s.askLabel}>Ask Pi</span>:undefined)}
      </div>
    </div>}
    <div className={s.toolbar} role="toolbar" aria-label="Slides toolbar" onMouseDown={e=>{if(e.target.closest('button'))e.preventDefault()}}>
      {button('Search the menus','search')}{button('New slide','plus')}{button('New slide with layout','create',canCreate&&pop('Create a slide'))}
      <hr/>{button('Undo','undo')}{button('Redo','redo')}{button('Print','print',null)}
      {button('Paint format','paint',target&&(()=>setPaint(paint?null:{font:target.font,size:target.size,bold:target.bold,italic:target.italic,color:target.color,underline:target.underline})),!!paint)}
      {button('Zoom','zoom',pop('Zoom'))}{button('Magnification',null,pop('Zoom'),undefined,<>{zoom===1?'Fit':Math.round(zoom*100)+'%'}<Icon name="down"/></>)}<hr/>
      {button('Select','pointer',()=>choose('select'),tool==='select')}{button('Text box','text',actions['Text box'],tool==='text')}
      {button('Shape','shape',writable&&pop('Shape'))}{button('Line','line',actions['Straight line'])}{button('Line options','down',writable&&pop('Line'))}<hr/>
      {target?<>{color('Fill color','fill')}{color('Border color','pen')}{button('Border weight','weight',null)}{button('Border dash','dash',null)}<hr/>
        <select aria-label="Font" value={target.font} onChange={e=>style({font:e.target.value})}>{fonts.map(f=><option key={f}>{f}</option>)}</select><hr/>
        {button('Decrease font size','minus')}<input key={target.id+':'+target.size} aria-label="Font size" type="number" min="1" max="400" defaultValue={target.size}
          onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}} onBlur={e=>{const size=+e.target.value;if(size>=1&&size<=400)style({size});else e.target.value=target.size}}/>
        {button('Increase font size','plus')}<hr/>{button('Bold','bold',actions.Bold,target.bold)}{button('Italic','italic',actions.Italic,target.italic)}
        {button('Underline','underline',actions.Underline,target.underline)}{color('Text color','color')}{button('Highlight','highlight',pop('Fill color'))}<hr/>
        {button('More formatting','more',pop('Format'))}</>:<>
        {button('Comment','addComment',null)}<hr/>{button('Background',null,writable&&pop('Change background'),undefined,'Background')}<hr/>
        {button('Layout',null,writable&&pop('Apply layout'),undefined,'Layout')}<hr/>
        {button('Theme',null,structure&&pop('Theme'),undefined,'Theme')}<hr/>
        {button('Transition',null,actions.Transition,undefined,'Transition')}</>}
      <span className={s.spacer}/>{button('Transform','transform',refine,undefined,'Transform')}{button('Editing mode','pointer',()=>pick(null))}
      {button('Toggle menus',compact?'down':'up',()=>collapse(!compact))}
    </div>
    <div className={s.mobile} data-mobile-bar="">{button('Undo','undo')}{button('Redo','redo')}{button('Add','plus',writable&&pop('Insert'))}
      {target&&button('Format','color',pop('Format'))}{button('Slideshow','play')}{button('Ask Pi','spark',askPi)}{button('More','more',pop('Options'))}</div>
    <div className={s.workspace} data-grid={grid} data-strip={strip} data-rail={rail}>
      <div className={s.strip}>
        <div className={s.film} aria-label="Filmstrip">
          {slides.map((page,i)=><button key={page.id} data-slide-index={i} aria-label={'Slide '+(i+1)} aria-current={page.id===slide.id} data-skip={!!page.skip}
            draggable={canReorder} onDragStart={e=>startReorder(e,i)} onDragEnd={()=>{reorderDrag.current=undefined;}}
            onDragOver={e=>e.preventDefault()} onDrop={e=>dropReorder(e,i)}
            onClick={()=>go(i)} onContextMenu={e=>{point(page);context(e,'Slide')}}>
            <small>{i+1}</small><div><Canvas slide={page} mode="thumbnail"/></div></button>)}
        </div>
        <div className={s.stripActions}>{button('Grid view','grid')}{button('Show filmstrip',strip?'left':'right')}{button('Add slide','create',canCreate&&pop('Create a slide'))}</div>
      </div>
      <div className={s.center}>
        <div className={s.desk} data-ruler={ruler}>
          <div className={s.stage} data-stage="" onContextMenu={e=>context(e,target?'Object':'Slide')}>
            {ruler&&<Rulers zoom={zoom} selected={target} editing={editing}/>}
            <Canvas slide={slide} mode={writable?'edit':'view'} selected={selected} editing={editing} select={pick} change={change} insert={insert} zoom={zoom} tool={tool} refine={refine} reset={reset}/>
          </div>
        </div>
        {suggestion&&<div className={s.enhance}><span>{button('Refine with Pi','spark',refine,undefined,target?'Refine selected text':'Refine text with Pi')}{button('Dismiss','close',()=>suggest(false))}</span></div>}
        {notes&&<><div className={s.splitter} role="separator" aria-label="Resize speaker notes" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId)}}
          onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))setHeight(Math.min(root.current.clientHeight*.5,Math.max(25,root.current.getBoundingClientRect().bottom-e.clientY-20)))}}><i/></div>
          <textarea className={s.notes} style={{height}} value={slide.notes} readOnly={!writable} onFocus={()=>{pick(null);last.current.key=''}}
            aria-label="Speaker notes" placeholder="Click to add speaker notes" onChange={e=>patch({notes:e.target.value},'notes:'+slide.id)}/></>}
      </div>
      <div className={s.rail}>{[['Slide','create','Create a slide'],['Image','image','Image'],['Templates','templates','Apply layout'],['Blocks','blocks','Shape'],['Media','media','Image'],['Uploads','folder','Image'],['Record','record',null],['Speaker','speaker','Present']].map(([label,glyph,name])=>
        <button key={label} disabled={!name} onClick={name?pop(name):undefined}><Icon name={glyph} size={20}/>{label}</button>)}</div>
      <button className={s.railToggle} aria-label="Toggle side panel" onClick={()=>toggleRail(!rail)}><Icon name={rail?'left':'right'}/></button>
    </div>
    {popup&&<Menu key={popup.name} popup={popup} actions={actions} close={close} show={show} selected={target} slide={slide}/>}
    {proposal&&proposal.slideId===slide.id&&proposal.objectId===selected&&proposal.before===target?.text&&
      <div className={s.review} role="dialog" aria-label="Pi suggestion"><strong><Icon name="spark"/> Pi suggestion</strong>
        {proposal.budget&&<small>Sheets · {proposal.budget.cell} · ${proposal.budget.total} · Revision {proposal.budget.revision}</small>}
        <del>{proposal.before}</del><p>{proposal.after}</p>
        <div><button onClick={()=>decide(false)}>Dismiss</button><button aria-label="Replace" onClick={()=>decide(true)}>Replace</button></div></div>}
    {(problems||hint)&&<div className={s.toast} role="alert">{problems?<>{status==='Conflict'?'Another edit was saved. Download your draft before reloading.':status}
      <button onClick={()=>download(deck)}>Download draft</button><button onClick={retry}>Retry</button><button onClick={reload}>Reload saved</button></>:hint}</div>}
    {showing&&<Show deck={deck} {...showing} exit={i=>{present(null);go(i);root.current.focus()}}/>}
  </div>
}
