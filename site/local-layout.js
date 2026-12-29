const names = {split: 'Two columns', notes: 'Reading view', poster: 'Poster'};

const layouts = {
  split: 'article{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.18fr);align-items:center;gap:2rem}@media(max-width:520px){article{grid-template-columns:1fr;gap:1rem}}',
  notes: 'article{max-width:58ch;margin:auto}h1{padding-bottom:.6em;border-bottom:1px solid currentColor}img{margin-top:1.4rem}',
  poster: 'article{display:grid;justify-items:center;text-align:center;max-width:68ch;margin:auto;padding:clamp(10px,4vw,38px) 0}h1{font-size:clamp(2.4rem,7vw,5.2rem)}img{width:min(100%,34rem);margin-top:1rem}',
};

const paint = {
  light: 'body{background:#fffaf0;color:#29201b}h1{color:#9b3725}',
  dark: 'body{background:#191e29;color:#eef0f7}h1{color:#ffc6a0}',
};

function escapeHTML(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function layoutRequest(text, current) {
  const type = /\b(?:poster|cover)\b/i.test(text) ? 'poster'
    : /\b(?:notes|reading|study)\b/i.test(text) ? 'notes'
    : /\b(?:columns?|split)\b/i.test(text) ? 'split'
    : undefined;
  const tone = /\b(?:dark|night)\b/i.test(text) ? 'dark'
    : /\b(?:light|day)\b/i.test(text) ? 'light'
    : undefined;
  const view = /\b(?:layout|view|theme|design)\b/i.test(text);
  const action = /\b(?:make|show|change|use|try|switch|render|display|turn|reformat|preview|give|set|want|prefer)\b/i.test(text);
  if ((type || tone || view) && (action || /^(?:a |the )?(?:two columns|reading view|poster|dark mode|light mode)[.!]?$/i.test(text))) {
    return {type: type ?? current?.type ?? 'split', tone: tone ?? current?.tone ?? 'light'};
  }
}

export function makeLayout(page, {type, tone}) {
  const title = '<h1>' + escapeHTML(page.title) + '</h1>';
  const body = '<p>' + escapeHTML(page.body) + '</p>';
  const artwork = page.artwork ? '<img data-slide-artwork>' : '';
  const contents = type === 'split' ? artwork ? '<div>' + title + body + '</div>' + artwork : title + body
    : title + body + artwork;
  return {
    name: names[type],
    html: '<article>' + contents + '</article>',
    css: 'h1{font:600 clamp(1.8rem,5vw,3.8rem)/1.05 Georgia,serif;margin:0 0 .5em}p{white-space:pre-wrap;margin:0}' +
      'img{border-radius:4px}' + (paint[tone] ?? paint.light) + layouts[type],
  };
}
