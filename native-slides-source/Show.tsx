import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import Canvas from './Canvas.tsx';
import Icon from './Icon.tsx';
import s from './editor.module.css';

export default function Show({deck,start,presenter,exit}){
  const [page,set]=useState(start),[notes,toggle]=useState(presenter);
  const swipe=useRef(0), root=useRef<HTMLDivElement>(null);
  const slide=deck.slides[page]??deck.slides[0];
  function step(delta){
    let next=page+delta;
    while(deck.slides[next]?.skip)next+=delta;
    if(deck.slides[next])set(next);
  }
  useEffect(()=>{root.current?.focus()},[]);
  return createPortal(<div ref={root} data-show="" className={s.show} tabIndex={-1}
    onTouchStart={e=>{swipe.current=e.touches[0].clientX}}
    onTouchEnd={e=>{const dx=e.changedTouches[0].clientX-swipe.current;if(Math.abs(dx)>40)step(dx>0?-1:1)}}
    onKeyDown={e=>{
      e.stopPropagation();
      if(e.key==='Escape')exit(page);
      else if(['ArrowRight','ArrowDown',' ','PageDown','Enter'].includes(e.key))step(1);
      else if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key))step(-1);
      else if(e.key==='Home')set(0);
      else if(e.key==='End')set(deck.slides.length-1);
      else return;
      e.preventDefault();
    }}>
    <div key={slide.id} className={s.screen} data-transition={slide.transition} onClick={()=>step(1)}><Canvas slide={slide} mode="present"/></div>
    {notes&&<div className={s.presenter}>{slide.notes||'No speaker notes'}</div>}
    <div className={s.player}><button aria-label="Previous slide" onClick={()=>step(-1)}><Icon name="left"/></button>
      {page+1} / {deck.slides.length}<button aria-label="Next slide" onClick={()=>step(1)}><Icon name="right"/></button>
      <button onClick={()=>toggle(!notes)}>Notes</button><button aria-label="Exit slideshow" onClick={()=>exit(page)}><Icon name="close"/></button>
    </div>
  </div>,document.body);
}
