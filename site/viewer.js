const byId = id => document.getElementById(id);
const status = byId('status');
const presentation = byId('presentation');
const stage = byId('slide');
const heading = byId('slide-title');
const artwork = byId('artwork');
const image = byId('slide-image');
const list = byId('slide-list');
const picker = byId('slide-picker');
const prev = byId('prev');
const next = byId('next');
const copyStatus = byId('copy-status');
const deckUrl = new URL('./deck.json', window.location.href);
const assetRoot = new URL('./assets/', deckUrl);

let deck;
let selected = -1;
let slideLinks = [];
let repository;

function readDeck(value) {
  const isSlide = slide => slide && typeof slide.id === 'string' && /^[a-z0-9][a-z0-9-]{0,99}$/.test(slide.id) &&
    typeof slide.title === 'string' && typeof slide.body === 'string';
  if (value?.schemaVersion !== 1 || !Array.isArray(value.slides) || !value.slides.length ||
      typeof value.title !== 'string' || !value.slides.every(isSlide) ||
      new Set(value.slides.map(slide => slide.id)).size !== value.slides.length) {
    throw new Error('Invalid deck');
  }
  return value;
}

function repositoryUrl(repository) {
  if (typeof repository !== 'string') return;
  const source = /^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(repository)
    ? `https://github.com/${repository}` : repository;
  const url = URL.parse(source);
  if (url?.origin === 'https://github.com' && /^\/[a-z0-9_.-]+\/[a-z0-9_.-]+\/?$/i.test(url.pathname)) {
    return new URL(url.pathname, url.origin).href;
  }
}

function artworkUrl(src) {
  if (typeof src !== 'string') return;
  const url = URL.parse(src, deckUrl);
  if (url?.href.startsWith(assetRoot.href) && /\.(?:avif|gif|jpe?g|png|webp)$/i.test(url.pathname)) {
    return url.href;
  }
}

function linkFor(slide) {
  const url = new URL(window.location.href);
  url.searchParams.set('slide', slide.id);
  url.hash = '';
  return url;
}

function addIndex() {
  slideLinks = deck.slides.map((slide, index) => {
    const option = new Option(`${index + 1}. ${slide.title}`, slide.id);
    picker.add(option);

    const number = document.createElement('span');
    number.className = 'number';
    number.textContent = String(index + 1).padStart(2, '0');
    const title = document.createElement('span');
    title.textContent = slide.title;
    const anchor = document.createElement('a');
    anchor.href = linkFor(slide).href;
    anchor.append(number, title);
    anchor.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      goTo(index);
      heading.focus({preventScroll: true});
    });
    const item = document.createElement('li');
    item.append(anchor);
    list.append(item);
    return anchor;
  });
}

function render() {
  if (!deck) return;
  const url = new URL(window.location.href);
  const id = url.searchParams.get('slide');
  const index = deck.slides.findIndex(candidate => candidate.id === id);
  const previous = selected;
  selected = Math.max(0, index);
  const slide = deck.slides[selected];

  if (id !== null && index === -1) {
    url.searchParams.set('slide', slide.id);
    window.history.replaceState(null, '', url);
  }

  stage.dataset.slideId = slide.id;
  heading.textContent = slide.title;
  byId('slide-body').textContent = slide.body;
  const src = artworkUrl(slide.artwork?.src);
  artwork.hidden = !src;
  stage.classList.toggle('with-artwork', !!src);
  if (src) {
    image.alt = typeof slide.artwork.alt === 'string' ? slide.artwork.alt : '';
    image.src = src;
  } else {
    image.removeAttribute('src');
    image.alt = '';
  }


  slideLinks.forEach((anchor, index) => {
    if (index === selected) anchor.setAttribute('aria-current', 'page');
    else anchor.removeAttribute('aria-current');
  });
  picker.value = slide.id;
  prev.disabled = selected === 0;
  next.disabled = selected === deck.slides.length - 1;
  byId('slide-position').textContent = `${selected + 1} of ${deck.slides.length}`;
  const progress = byId('deck-progress');
  progress.max = deck.slides.length;
  progress.value = selected + 1;
  copyStatus.textContent = '';
  document.title = slide.title === deck.title ? deck.title : `${slide.title} · ${deck.title}`;
  if (repository) {
    const feedback = new URL(repository + '/issues/new');
    const slideLink = new URL('./', deckUrl);
    slideLink.searchParams.set('slide', slide.id);
    feedback.searchParams.set('title', `Slide feedback: ${slide.title}`);
    feedback.searchParams.set('body', `Slide: ${slideLink.href}\nPublished revision: ${deck.revision}\n\nComment or suggested change:\n`);
    byId('slide-feedback').href = feedback.href;
  }

  if (previous !== selected) {
    stage.classList.remove('is-changing');
    window.requestAnimationFrame(() => stage.classList.add('is-changing'));
  }
}

function goTo(index) {
  const slide = deck?.slides[index];
  if (!slide || index === selected) return;
  window.history.pushState(null, '', linkFor(slide));
  render();
}

async function copyLink(url, label) {
  try {
    await navigator.clipboard.writeText(url.href);
    copyStatus.textContent = `${label} copied.`;
  } catch {
    copyStatus.textContent = url.href;
  }
}

image.addEventListener('error', () => {
  artwork.hidden = true;
  stage.classList.remove('with-artwork');
});
prev.addEventListener('click', () => goTo(selected - 1));
next.addEventListener('click', () => goTo(selected + 1));
picker.addEventListener('change', () => goTo(deck.slides.findIndex(slide => slide.id === picker.value)));
window.addEventListener('popstate', render);
window.addEventListener('hashchange', render);
byId('copy-deck').addEventListener('click', () => copyLink(deckUrl, 'Deck JSON link'));
byId('copy-slide').addEventListener('click', () => copyLink(linkFor(deck.slides[selected]), 'Slide link'));

document.addEventListener('keydown', event => {
  if (!deck || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      (event.target instanceof Element && event.target.closest('input, select, textarea, [contenteditable]'))) return;
  const destination = {ArrowLeft: selected - 1, ArrowRight: selected + 1, Home: 0, End: deck.slides.length - 1};
  if (Object.hasOwn(destination, event.key)) {
    event.preventDefault();
    goTo(destination[event.key]);
  }
});

async function openDeck() {
  status.textContent = 'Loading the published deck…';
  status.hidden = false;
  try {
    const response = await fetch(deckUrl, {cache: 'no-cache'});
    if (!response.ok) throw new Error('Deck unavailable');
    deck = readDeck(await response.json());
    byId('deck-title').textContent = deck.title;
    repository = repositoryUrl(deck.repository)?.replace(/\/$/, '');
    if (repository) {
      const link = byId('repo-link');
      link.href = repository;
      link.hidden = false;
      byId('contribute-slide').href = repository + '/blob/main/CONTRIBUTING.md';
      byId('participate').hidden = false;
    }
    addIndex();
    status.hidden = true;
    presentation.hidden = false;
    render();
  } catch {
    status.textContent = 'The published deck could not load. Try reloading the page or opening Deck JSON.';
    status.hidden = false;
  }
}

void openDeck();
