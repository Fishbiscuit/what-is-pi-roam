const names = {split: 'Two columns', notes: 'Reading view', poster: 'Poster', board: 'Design board'};

const layouts = {
  split: 'article{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.18fr);align-items:center;gap:2rem}@media(max-width:520px){article{grid-template-columns:1fr;gap:1rem}}',
  notes: 'article{max-width:58ch;margin:auto}h1{padding-bottom:.6em;border-bottom:1px solid currentColor}img{margin-top:1.4rem}',
  poster: 'article{display:grid;justify-items:center;text-align:center;max-width:68ch;margin:auto;padding:clamp(10px,4vw,38px) 0}h1{font-size:clamp(2.4rem,7vw,5.2rem)}img{width:min(100%,34rem);margin-top:1rem}',
  board: [
    'body{background-image:radial-gradient(color-mix(in srgb,currentColor 22%,transparent) 1px,transparent 1px);background-size:18px 18px}',
    'article.board{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.8fr);align-items:start;gap:clamp(10px,2.5vw,24px);max-width:70rem;margin:auto}',
    '.board header,.board section,.board figure{margin:0;padding:clamp(12px,2.4vw,24px);background:var(--slide-panel);border:1px solid color-mix(in srgb,currentColor 23%,transparent);border-radius:10px;box-shadow:0 3px 0 color-mix(in srgb,currentColor 12%,transparent)}',
    '.board header,.board .board-wide{grid-column:1/-1}',
    '.board header{border-inline-start:5px solid var(--slide-accent)}',
    '.board h1{margin:0;font-size:clamp(1.6rem,4.6vw,3rem)}',
    '.board img{width:100%;max-height:44vh;object-fit:contain}',
    '@media(max-width:520px){article.board{grid-template-columns:minmax(0,1fr)}}',
  ].join(''),
};

export const themeTokens = {
  light: {paper: '#fffaf0', ink: '#29201b', accent: '#9b3725', panel: '#ffffff'},
  dark: {paper: '#191e29', ink: '#eef0f7', accent: '#ffc6a0', panel: '#282e3d'},
  blue: {paper: '#dceaff', ink: '#102b54', accent: '#214ac4', panel: '#f5f9ff'},
};

function escapeHTML(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function makeLayout(page, {type, tone}) {
  const layout = Object.hasOwn(layouts, type) ? type : 'split';
  const palette = Object.hasOwn(themeTokens, tone) ? themeTokens[tone] : themeTokens.light;
  const title = '<h1>' + escapeHTML(page.title) + '</h1>';
  const body = '<p>' + escapeHTML(page.body) + '</p>';
  const artwork = page.artwork ? '<img data-slide-artwork>' : '';
  let html;
  if (layout === 'board') {
    const notes = artwork ? '<section>' + body + '</section>' : '<section class="board-wide">' + body + '</section>';
    html = '<article class="board"><header>' + title + '</header>' + notes +
      (artwork ? '<figure>' + artwork + '</figure>' : '') + '</article>';
  } else {
    const contents = layout === 'split' && artwork ? '<div>' + title + body + '</div>' + artwork : title + body + artwork;
    html = '<article>' + contents + '</article>';
  }
  return {
    name: names[layout],
    html,
    css: 'h1{font:600 clamp(1.8rem,5vw,3.8rem)/1.05 Georgia,serif;margin:0 0 .5em}p{white-space:pre-wrap;margin:0}' +
      'img{border-radius:4px}' +
      'body{--slide-panel:' + palette.panel + ';--slide-accent:' + palette.accent + ';background:' + palette.paper + ';color:' + palette.ink + '}' +
      'h1{color:var(--slide-accent)}' + layouts[layout],
  };
}
