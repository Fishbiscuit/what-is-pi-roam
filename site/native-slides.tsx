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

const storyScenes = new Map([
  ['what-is-pi-roam', {paper: '#fff3e5', ink: '#203047', accent: '#d14838', transition: 'None'}],
  ['where-pi-runs', {paper: '#edf1fb', ink: '#203047', accent: '#355ead', transition: 'Fade'}],
  ['how-a-session-works', {paper: '#fff5e8', ink: '#203047', accent: '#c44739', transition: 'Slide from right'}],
  ['build-an-app', {paper: '#202c3d', ink: '#fff5e8', accent: '#a8dcd6', transition: 'Fade'}],
  ['reading-game', {paper: '#fff3e5', ink: '#203047', accent: '#d14838', transition: 'Fade'}],
  ['shared-canvas', {paper: '#edf1fb', ink: '#203047', accent: '#355ead', transition: 'Fade'}],
  ['agent-board', {paper: '#e5f3ec', ink: '#153f3a', accent: '#276f5c', transition: 'Slide from right'}],
  ['plugin-map', {paper: '#e5f3ec', ink: '#153f3a', accent: '#276f5c', transition: 'Slide from right'}],
  ['work-together', {paper: '#edf1fb', ink: '#203047', accent: '#355ead', transition: 'Fade'}],
  ['gh-20579892', {paper: '#ffc9bf', ink: '#3b211f', accent: '#a42d32', transition: 'Fade'}],
]);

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
  const scene = storyScenes.get(source.id);
  if (scene) {
    page.background = scene.paper;
    Object.assign(page, {transition: scene.transition});
    Object.assign(title, {
      y: 63, h: 122, size: 48, font: 'Georgia', bold: true, color: scene.ink,
      ...(source.id === 'what-is-pi-roam' ? {size: 49, h: 144} : {}),
    });
    Object.assign(body, {y: 213, size: 22, color: scene.ink, spacing: 1.24});
    if (source.id === 'what-is-pi-roam') Object.assign(body, {y: 234, size: 22});
    page.objects.push({
      ...object('rect', 45, 39, 40, 4), id: source.id + '-accent',
      fill: scene.accent, stroke: 'transparent',
    });
  }
  if (source.id === 'work-together') {
    const blocks = source.body.split('\n\n').map(block => block.split('\n'));
    if (blocks.length === 2 && blocks.every(block => block.length === 2)) {
      Object.assign(title, {y: 59, h: 76, size: 46});
      const lanes = blocks.flatMap(([heading, detail], index) => {
        const y = 142 + index * 111;
        return [{
          ...object('rect', 43, y, 631, 103), id: source.id + '-lane-' + index,
          fill: index === 0 ? '#ffffff' : '#e0f2ea', stroke: 'transparent',
        }, {
          ...object('text', 57, y + 7, 602, 43), id: source.id + '-flow-' + index,
          text: heading, size: 23, color: '#203047', bold: true,
        }, {
          ...object('text', 57, y + 43, 602, 58), id: source.id + '-detail-' + index,
          text: detail, size: 17, color: '#203047',
        }];
      });
      page.objects.splice(1, 1, ...lanes);
    }
  }
  if (source.artwork) {
    Object.assign(title, {w: 282, h: 109, size: 37});
    Object.assign(body, {w: 282, h: 215, size: 20});
    if (scene) {
      Object.assign(title, {y: 54, w: 284, h: 140, size: 33});
      Object.assign(body, {y: 198, h: 199, size: 19});
    }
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
      writable={false} allowStructure={false} trackRange status="Community deck"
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
