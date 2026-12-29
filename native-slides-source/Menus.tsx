import React,{useEffect,useRef,useState} from 'react';
import Icon from './Icon.tsx';
import {layoutNames} from './model.mjs';
import s from './editor.module.css';

export const bar=['File','Edit','View','Insert','Format','Slide','Arrange','Tools','Extensions','Help'];
// A trailing angle opens a submenu. Unavailable provider actions never run.
const menus={
  File:'Rename|Download|–|Version history|Print',
  Edit:'Undo|Redo|–|Cut|Copy|Paste|Delete|Duplicate|–|Select next object',
  View:'Slideshow|Presenter view|–|Show ruler|Show speaker notes|Show filmstrip|Grid view|Hide menus',
  Insert:'Help me visualize ›|–|Image ›|Text box|Shape ›|Building blocks|Diagram ›|Table ›|Chart ›|Line ›|Word art|–|Speaker spotlight|Video|Audio|–|Special characters|Animation|–|Link|Comment|–|New slide|Create a slide ›',
  Format:'Text ›|Align & indent ›|Line & paragraph spacing ›|Bullets & numbering ›|–|Table ›|Image ›|Borders & lines ›|–|Format options|Clear formatting',
  Slide:'New slide|–|Create a slide ›|Beautify as image|–|Templates|Duplicate slide|Delete slide|Skip slide|Move slide ›|–|Change background|Apply layout ›|Transition|–|Edit theme|Change theme',
  Arrange:'Order ›|Align ›|Distribute ›|Center on page ›|Rotate ›|Image ›|–|Group|Ungroup',
  Tools:'Search the menus|Spelling|–|Format options|Keyboard shortcuts',
  Extensions:'Add-ons|Apps Script',
  Help:'Search the menus|Ask Pi|Keyboard shortcuts|About Slides',
  Shape:'Rectangle|Ellipse',Line:'Straight line',Image:'Upload from computer',
  'Move slide':'Move up|Move down|Move to beginning|Move to end',
  'Center on page':'Horizontally|Vertically',
  Rotate:'Rotate clockwise 90°|Rotate counterclockwise 90°|Reset rotation',
  Order:'Bring to front|Bring forward|Send backward|Send to back',
  Text:'Bold|Italic|Underline|Text color|–|Increase font size|Decrease font size',
  'Align & indent':'Left|Center|Right|–|Top|Middle|Bottom',
  'Line & paragraph spacing':'Single|1.15|1.5|Double',
  'Borders & lines':'Border color|Fill color',
  Present:'Presenter view|Start from beginning|Slideshow',
  Options:'New slide|Duplicate slide|Delete slide|Move slide ›|Apply layout ›|Change background|–|Show speaker notes|Grid view|Download|Keyboard shortcuts',
  Object:'Cut|Copy|Paste|Delete|Duplicate|–|Order ›|Rotate ›|Center on page ›|Format options|Clear formatting',
  Zoom:'Fit|50%|75%|100%|125%|150%|200%',
  Transition:'None|Fade|Slide from right',
  Theme:'Simple light|Simple dark|Paper|Marine',
};
const glyphs={'New slide':'plus','Create a slide':'create','Beautify as image':'spark','Text box':'text',Shape:'shape',Image:'image',
  'Building blocks':'blocks',Diagram:'group',Table:'table',Chart:'chart',Line:'line','Word art':'color','Speaker spotlight':'speaker',
  Video:'video',Audio:'media',Animation:'duplicate',Link:'link',Comment:'addComment','Help me visualize':'spark',
  Templates:'templates','Duplicate slide':'duplicate','Delete slide':'delete','Skip slide':'skip','Move slide':'move',
  'Change background':'fill','Apply layout':'layout',Transition:'duplicate','Edit theme':'palette','Change theme':'paint',
  Order:'order',Align:'align',Distribute:'weight','Center on page':'center',Rotate:'rotate',Group:'group',Ungroup:'group',
  Text:'bold','Align & indent':'align','Line & paragraph spacing':'move','Bullets & numbering':'dash','Borders & lines':'minus',
  'Format options':'paint','Clear formatting':'italic',Undo:'undo',Redo:'redo',Print:'print',Download:'download',Slideshow:'play'};
const shortcuts={'Ask Pi':'⌘/Ctrl+Shift+Space','New slide':'Ctrl+M',Undo:'⌘Z',Redo:'⌘⇧Z',Group:'⌘+Option+G',Ungroup:'⌘+Option+Shift+G',
 'Clear formatting':'⌘\\',Comment:'⌘+Option+M',Link:'⌘K',Bold:'⌘B',Italic:'⌘I',Underline:'⌘U',Copy:'⌘C',Paste:'⌘V',Cut:'⌘X',Duplicate:'⌘D'};
export const colors=['transparent','#000000','#434343','#666666','#999999','#cccccc','#eeeeee','#ffffff',
 '#980000','#ff0000','#ff9900','#ffff00','#00ff00','#00ffff','#4a86e8','#0000ff','#9900ff','#ff00ff',
 '#f4cccc','#fce5cd','#fff2cc','#d9ead3','#d0e0e3','#c9daf8','#cfe2f3','#d9d2e9','#ead1dc',
 '#cc0000','#e69138','#f1c232','#6aa84f','#45818e','#3c78d8','#0b5394','#674ea7','#a64d79'];
const palette=['Change background','Border color','Fill color','Text color'];
export function Menu({popup,actions,show,close,selected,slide}){
  const {name,x,y}=popup;
  const box=useRef<HTMLDivElement>(null);
  const [query,setQuery]=useState('');
  const layout=name==='Apply layout'||name==='Create a slide';
  const rows=name==='Search the menus'?Object.keys(actions).filter(k=>actions[k]&&k.toLowerCase().includes(query.toLowerCase())):menus[name]?.split('|');
  useEffect(()=>{
    const click=e=>{if(!box.current?.contains(e.target)&&!e.target.closest('[data-menu]'))close()};
    document.addEventListener('pointerdown',click);
    return ()=>document.removeEventListener('pointerdown',click);
  },[]);
  function pick(action,arg?){close();action?.(arg)}
  return <div ref={box} className={s.popup} role="menu" aria-label={name} style={{'--x':x+'px','--y':y+'px','--mw':layout?'410px':'322px'} as React.CSSProperties}
    onKeyDown={e=>{
      if(!['ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();
      const buttons=[...box.current.querySelectorAll<HTMLButtonElement>('button:enabled')];
      buttons.at((buttons.indexOf(document.activeElement as any)+(e.key==='ArrowUp'?-1:1))%buttons.length)?.focus();
    }}>
    {layout?<div className={s.layouts}>{layoutNames.map((label,i)=><button key={label} aria-pressed={name==='Apply layout'&&slide.layout===label}
      onClick={()=>pick(actions[name],label)}><span data-layout={i}>{i!==10&&<><b/><i/>{i===3&&<i/>}</>}</span>{label}</button>)}</div>
    :palette.includes(name)?<div className={s.palette}>{colors.map(color=><button key={color} title={color} aria-label={color} style={{background:color}} onClick={()=>pick(actions[name],color)}>{color==='transparent'?'∅':''}</button>)}</div>
    :name==='Format options'&&selected?<div className={s.properties}><strong>Size and position</strong>
      {Object.entries({x:'X',y:'Y',w:'Width',h:'Height',rotation:'Rotation'}).map(([field,label])=>
        <label key={field}>{label}<input type="number" step="1" value={Math.round(selected[field]*100)/100}
          onChange={e=>actions[name]({[field]:Math.min(3600,Math.max(['w','h'].includes(field)?1:-3600,+e.target.value))})}/>{field==='rotation'?'°':'pt'}</label>)}</div>
    :rows?<>{name==='Search the menus'&&<input autoFocus aria-label={name} value={query} placeholder="Search the menus" onChange={e=>setQuery(e.target.value)}/>}
      {rows.map((row,i)=>{
        if(row==='–')return <hr key={i}/>;
        const label=row.replace(/ ›$/,''),next=label!==row||palette.includes(label)||label==='Format options';
        const enabled=label==='Image'&&['Arrange','Format'].includes(name)?false:next?(menus[label]&&(!['Order','Rotate','Center on page','Text','Borders & lines','Align & indent','Line & paragraph spacing'].includes(label)||selected)||actions[label]):actions[label];
        return <button key={i} type="button" role="menuitem" disabled={!enabled} title={!enabled?'Unavailable in this view':undefined}
          onClick={()=>next?show(label,x,y):pick(actions[label])}>
          <span>{glyphs[label]&&<Icon name={glyphs[label]}/>}</span>{label}<small>{next?'▸':shortcuts[label]}</small>
        </button>
      })}</>:<div className={s.properties}><strong>{name}</strong>
      {name==='Keyboard shortcuts'?<p>⌘ or Ctrl + Shift + Space · Ask Pi<br/>Ctrl M · New slide<br/>⌘ D · Duplicate<br/>⌘ Z · Undo<br/>⌘ Shift Z · Redo<br/>Arrows · Move<br/>Tab · Next object<br/>Enter · Edit text<br/>Esc · Leave editing or slideshow</p>
       :name==='Access'?<p>Access is managed by this Pi workspace. This presentation is saved in Pi.</p>
       :name==='Version history'?<p>Use Undo and Redo for changes made since opening this presentation.</p>
       :<p>Local Pi presentation. Double-click text to edit it or select a box to refine it in the current Pi conversation.</p>}
      <button onClick={close}>Close</button></div>}
  </div>
}
