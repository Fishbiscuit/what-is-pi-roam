import React, {useLayoutEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {createRoot} from 'react-dom/client';
import Editor from '@native-slides/Editor';
import {newSlide, object} from '@native-slides/model';
import './native-slides.css';

type PublishedSlide = {
  id: string;
  title: string;
  body: string;
  artwork?: {src: string; alt: string};
};
type PublishedDeck = {title: string; slides: PublishedSlide[]};
type MountOptions = {
  deck: PublishedDeck;
  select: (id: string) => void;
  openPi: () => void;
  resetPreview: () => void;
};

function nativeSlide(source: PublishedSlide) {
  const page = newSlide('Title and body');
  page.id = source.id;
  const [title, body] = page.objects;

  // Keep text as native objects so the stage, filmstrip and slideshow use the same deck.
  Object.assign(title, {
    id: source.id + '-title', text: source.title, x: 43, y: 44, w: 630, h: 101, size: 44,
    font: 'Arial', color: '#202124', placeholder: '', valign: 'middle',
  });
  Object.assign(body, {
    id: source.id + '-body', text: source.body, x: 45, y: 155, w: 600, h: 208, size: 25,
    color: '#4c4d50', placeholder: '', spacing: 1.35,
  });
  if (source.artwork) {
    Object.assign(title, {w: 282, h: 109, size: 37});
    Object.assign(body, {w: 282, h: 204, size: 20});
    page.objects.push({
      ...object('image', 343, 54, 335, 297),
      id: source.id + '-artwork',
      src: source.artwork.src,
      text: source.artwork.alt,
      stroke: 'transparent',
    });
  }
  return page;
}

function NativeDeck({deck, active, preview, onSelect, openPi, resetPreview}) {
  const shell = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    // Portal into the native stage so custom views never replace the editor or its slide navigation.
    setStage(shell.current?.querySelector<HTMLElement>('[data-stage]') ?? null);
  }, []);

  return <div className="native-slides-shell" data-native-slides="" ref={shell}>
    <Editor deck={deck} activeSlideId={active} initial={{slideId: active}}
      writable={false} allowStructure={false} trackRange status="Published deck"
      navigation={undefined} agent={undefined} proposal={undefined} resolve={undefined}
      save={() => {}} retry={() => {}} reload={() => {}}
      select={onSelect} onAskPi={() => {openPi(); return '';}}/>
    {preview !== null && stage && createPortal(
      <div data-native-preview="" onContextMenu={event => event.stopPropagation()}>
        <iframe title="Pi’s custom slide view" sandbox="" referrerPolicy="no-referrer" srcDoc={preview}/>
        <button type="button" onClick={resetPreview}>Return to published slide</button>
      </div>,
      stage,
    )}
  </div>;
}

export function mountSlides(container: HTMLElement, options: MountOptions) {
  const deck = {title: options.deck.title, slides: options.deck.slides.map(nativeSlide)};
  if (!deck.slides.length) throw new Error('The published deck has no slides.');
  const ids = new Set(deck.slides.map(slide => slide.id));
  const root = createRoot(container);
  let active = deck.slides[0].id;
  let preview: string | null = null;

  function select(id: string) {
    if (!ids.has(id) || id === active) return;
    active = id;
    preview = null;
    render();
  }

  function render() {
    root.render(<NativeDeck deck={deck} active={active} preview={preview}
      openPi={options.openPi} resetPreview={options.resetPreview}
      onSelect={(id: string) => {
        if (!ids.has(id)) return false;
        if (id !== active) {
          select(id);
          options.select(id);
        }
        return true;
      }}/>);
  }

  render();
  return {
    select,
    showPreview(html: string | null) {
      if (html === preview) return;
      preview = html;
      render();
    },
    unmount() { root.unmount(); },
  };
}
