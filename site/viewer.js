import {attachPiPanel} from './pi-panel.js';
import {contributionPrompt, introGuide} from './ask-pi-guide.js';

const byId = id => document.getElementById(id);
const status = byId('status');
const copyStatus = byId('copy-status');
const deckUrl = new URL('./deck.json', window.location.href);
const assetRoot = new URL('./assets/', deckUrl);
let deck;
let editor;
let selected = -1;
let repository;

const pi = attachPiPanel({showPreview: view => editor?.showPreview(view)});

function artworkUrl(src) {
  if (typeof src !== 'string') return;
  const url = URL.parse(src, deckUrl);
  if (url?.href.startsWith(assetRoot.href) && /\.(?:avif|gif|jpe?g|png|webp)$/i.test(url.pathname)) return url.href;
}

function readDeck(value) {
  const isSlide = slide => slide && typeof slide.id === 'string' && /^[a-z0-9][a-z0-9-]{0,99}$/.test(slide.id) &&
    typeof slide.title === 'string' && typeof slide.body === 'string';
  if (value?.schemaVersion !== 1 || !Array.isArray(value.slides) || !value.slides.length ||
      typeof value.title !== 'string' || !value.slides.every(isSlide) ||
      new Set(value.slides.map(slide => slide.id)).size !== value.slides.length) {
    throw Error('Invalid deck');
  }
  return {...value, slides: value.slides.map(slide => {
    const src = artworkUrl(slide.artwork?.src);
    return {...slide, artwork: src && {src, alt: String(slide.artwork.alt ?? '')}};
  })};
}

function repositoryUrl(value) {
  if (typeof value !== 'string') return;
  const source = /^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(value) ? 'https://github.com/' + value : value;
  const url = URL.parse(source);
  if (url?.origin === 'https://github.com' && /^\/[a-z0-9_.-]+\/[a-z0-9_.-]+\/?$/i.test(url.pathname)) {
    return new URL(url.pathname, url.origin).href.replace(/\/$/, '');
  }
}

function linkFor(slide) {
  const url = new URL('./', deckUrl);
  url.searchParams.set('slide', slide.id);
  return url;
}

function render() {
  if (!editor) return;
  const id = new URLSearchParams(window.location.search).get('slide');
  const index = deck.slides.findIndex(candidate => candidate.id === id);
  selected = Math.max(0, index);
  const slide = deck.slides[selected];
  if (id !== null && index === -1) window.history.replaceState(null, '', linkFor(slide));

  editor.select(slide.id);
  const guide = Object.hasOwn(introGuide, slide.id) ? introGuide[slide.id] : undefined;
  pi.select(slide, guide);
  const sourceLink = byId('slide-source');
  sourceLink.hidden = !guide?.source;
  if (guide?.source) {
    sourceLink.href = guide.source.href;
    sourceLink.textContent = guide.source.label;
  }
  byId('prompt-status').textContent = '';
  copyStatus.textContent = '';
  document.title = slide.title === deck.title ? deck.title : slide.title + ' · ' + deck.title;
  if (repository) {
    const feedback = new URL(repository + '/issues/new');
    feedback.searchParams.set('title', 'Slide feedback: ' + slide.title);
    feedback.searchParams.set('body', 'Slide: ' + linkFor(slide).href + '\nPublished revision: ' + deck.revision + '\n\nComment or suggested change:\n');
    byId('slide-feedback').href = feedback.href;
  }
}

function select(id) {
  const slide = deck.slides.find(page => page.id === id);
  if (!slide) return false;
  if (id !== deck.slides[selected]?.id) {
    window.history.pushState(null, '', linkFor(slide));
    render();
  }
  return true;
}

async function copyLink(url, label) {
  try {
    await navigator.clipboard.writeText(url.href);
    copyStatus.textContent = label + ' copied.';
  } catch {
    copyStatus.textContent = url.href;
  }
}

byId('ask-pi').addEventListener('click', pi.open);
byId('copy-pr-prompt').addEventListener('click', async () => {
  const feedback = byId('prompt-status');
  try {
    await navigator.clipboard.writeText(contributionPrompt);
    feedback.textContent = 'Prompt copied.';
  } catch {
    feedback.textContent = contributionPrompt;
  }
});
window.addEventListener('popstate', render);
byId('copy-deck').addEventListener('click', () => copyLink(deckUrl, 'Deck JSON link'));
byId('copy-slide').addEventListener('click', () => copyLink(linkFor(deck.slides[selected]), 'Slide link'));

async function openDeck() {
  status.textContent = 'Loading the published deck…';
  status.hidden = false;
  try {
    const [response, {mountSlides}] = await Promise.all([
      fetch(deckUrl, {cache: 'no-cache'}),
      import('./native-slides.js'),
    ]);
    if (!response.ok) throw Error('Deck unavailable');
    deck = readDeck(await response.json());
    repository = repositoryUrl(deck.repository);
    if (repository) {
      const link = byId('repo-link');
      link.href = repository;
      link.hidden = false;
      byId('slide-feedback').hidden = false;
      const contribute = byId('contribute-slide');
      contribute.href = repository + '/blob/main/CONTRIBUTING.md';
      contribute.hidden = false;
    }
    editor = mountSlides(byId('native-slides'), {deck, select, openPi: pi.open, resetPreview: pi.resetPreview});
    byId('copy-slide').disabled = false;
    render();
    status.hidden = true;
  } catch {
    status.textContent = 'Slides could not open. Try reloading the page or opening Deck JSON.';
  }
}

void openDeck();
