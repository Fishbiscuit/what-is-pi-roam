export const originalView = Object.freeze({layout: 'original', tone: 'light', motion: false});

export const viewActions = Object.freeze({
  slide: {label: 'Original slide layout', patch: {layout: 'original'}},
  board: {label: 'Design board', patch: {layout: 'board'}},
  poster: {label: 'Poster', patch: {layout: 'poster'}},
  reading: {label: 'Reading view', patch: {layout: 'notes'}},
  split: {label: 'Two columns', patch: {layout: 'split'}},
  light: {label: 'Light palette', patch: {tone: 'light'}},
  dark: {label: 'Dark palette', patch: {tone: 'dark'}},
  blue: {label: 'Blue palette', patch: {tone: 'blue'}},
  party: {label: 'Party motion on', patch: {motion: true}},
  still: {label: 'Party motion off', patch: {motion: false}},
  reset: {label: 'Original slide restored', patch: originalView},
});

export function isViewRequest(text) {
  if (/^\s*(what|why|where|when|how|who)\b/i.test(text)) return false;
  if (/^(?:slide|board|poster|reading|split|light|dark|blue|party|still|reset)(?: mode| view)?[.!]?$/i.test(text.trim())) return true;
  const hasControl = /\b(original slide|regular slide|layout|view|ui|interface|board|pinboard|canva|canvas|poster|reading|columns?|palette|colou?rs?|theme|background|dark|night|lights?|blue|party|wild|crazy|motion|animations?|confetti|reset)\b/i.test(text);
  const asksToChange = /\b(make|show|change|switch|swap|set|put|turn|try|use|animate|go|reset|stop|restore|prefer|please)\b/i.test(text);
  return hasControl && asksToChange;
}

export function parseViewAction(text) {
  const action = typeof text === 'string' ? text.trim().toLowerCase() : '';
  return Object.hasOwn(viewActions, action) ? action : null;
}
