import {createLocalPi} from './local-pi.js';
import {layoutRequest, makeLayout} from './local-layout.js';

const allowed = new Set('article aside blockquote br div em figcaption figure footer h1 h2 h3 h4 header hr li main mark ol p section small span strong ul'.split(' '));

function previewDocument({html, css}, artwork) {
  if (typeof html !== 'string' || typeof css !== 'string' || html.length > 24000 || css.length > 12000) {
    throw Error('This layout is too large to preview.');
  }
  // A template keeps untrusted markup inert. Copy only elements this presentation can display.
  const source = document.createElement('template');
  source.innerHTML = html;
  const output = document.createElement('div');
  let count = 0;
  function copy(nodes, into, depth) {
    if (depth > 20) return;
    for (const node of nodes) {
      if (++count > 800) return;
      if (node.nodeType === Node.TEXT_NODE) {
        into.append(document.createTextNode(node.textContent));
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const tag = node.localName;
        if (tag === 'img' && node.hasAttribute('data-slide-artwork') && artwork?.src) {
          const image = document.createElement('img');
          image.src = artwork.src;
          image.alt = artwork.alt;
          image.referrerPolicy = 'no-referrer';
          into.append(image);
        } else if (allowed.has(tag)) {
          const part = document.createElement(tag);
          const classes = node.getAttribute('class');
          if (classes) part.className = classes.slice(0, 256);
          copy(node.childNodes, part, depth + 1);
          into.append(part);
        }
      }
    }
  }
  copy(source.content.childNodes, output, 0);
  if (!output.textContent.trim() && !output.querySelector('img')) throw Error('Pi returned an empty layout.');
  const rules = "default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'";
  const images = artwork?.src ? '; img-src ' + new URL(artwork.src).href : '';
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta http-equiv="Content-Security-Policy" content="' + rules + images + '">' +
    '<style>html{color-scheme:light}body{margin:0;padding:clamp(20px,5vw,56px);font:16px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}img{display:block;max-width:100%;height:auto}' +
    css.replaceAll('<', '') + '</style><body>' + output.innerHTML + '</body></html>';
}

export function attachPiPanel({showPreview}) {
  const get = id => document.getElementById(id);
  const panel = get('pi-panel'), close = get('pi-close');
  const opener = get('ask-pi'), questions = get('pi-questions');
  const connect = get('pi-connect'), start = get('pi-start-local'), stop = get('pi-disconnect');
  const layout = get('pi-layout'), layoutChoice = get('pi-layout-choice');
  const form = get('pi-chat'), prompt = get('pi-prompt'), send = get('pi-send'), log = get('pi-messages');
  const status = get('pi-status'), contextLabel = get('pi-slide-context');
  const threads = new Map();
  const views = new Map();
  let active, local, pending, previousFocus;
  let state = 'idle';

  function bubble(message) {
    const block = document.createElement('div');
    block.className = 'pi-message';
    block.dataset.role = message.role;
    block.textContent = message.content;
    log.append(block);
  }

  function drawMessages() {
    log.replaceChildren();
    for (const message of threads.get(active?.id) ?? []) bubble(message);
    log.scrollTop = log.scrollHeight;
  }

  function drawPreview() {
    showPreview(views.get(active?.id)?.document ?? null);
  }

  function sync() {
    connect.hidden = state === 'ready';
    start.disabled = state === 'loading';
    start.textContent = start.disabled ? 'Loading local model…' : 'Download local model';
    form.hidden = state !== 'ready';
    stop.hidden = state === 'idle';
    prompt.disabled = !!pending;
    send.disabled = !!pending || !prompt.value.trim();
    layout.disabled = !active;
    for (const button of questions.children) button.disabled = !!pending;
  }

  function showLayout(config) {
    const preview = makeLayout(active, config);
    views.set(active.id, {...config, document: previewDocument(preview, active.artwork)});
    drawPreview();
    status.textContent = preview.name + ' preview is open.';
    return preview.name;
  }

  async function loadLocal() {
    if (state !== 'idle') return;
    const client = createLocalPi({onProgress: progress => {
      if (local === client) status.textContent = progress.text || 'Preparing the local model…';
    }});
    local = client;
    state = 'loading';
    status.textContent = 'Preparing the local model…';
    sync();
    try {
      await client.load();
      if (local !== client) return;
      state = 'ready';
      sync();
      status.textContent = 'Local model ready.';
      if (!panel.hidden) prompt.focus();
    } catch (error) {
      if (local !== client) return;
      client.close();
      local = undefined;
      state = 'idle';
      status.textContent = error.message;
      sync();
    }
  }

  function open() {
    if (!panel.hidden) return;
    previousFocus = document.activeElement;
    panel.hidden = false;
    opener.setAttribute('aria-expanded', 'true');
    close.focus();
    sync();
  }

  close.addEventListener('click', () => {
    panel.hidden = true;
    opener.setAttribute('aria-expanded', 'false');
    if (previousFocus?.isConnected) previousFocus.focus({preventScroll: true});
  });
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); close.click(); }
  });
  start.addEventListener('click', () => void loadLocal());
  stop.addEventListener('click', () => {
    local?.close();
    local = undefined;
    pending = undefined;
    state = 'idle';
    threads.clear();
    prompt.value = '';
    drawMessages();
    sync();
    status.textContent = 'Local model stopped.';
    start.focus();
  });
  layout.addEventListener('click', () => {
    if (active) showLayout({type: layoutChoice.value, tone: 'light'});
  });
  function resetPreview() {
    views.delete(active?.id);
    drawPreview();
    status.textContent = 'Original slide restored.';
  }
  prompt.addEventListener('input', sync);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const text = prompt.value.trim();
    if (!text || !active || state !== 'ready' || pending) return;
    const current = active;
    const thread = threads.get(current.id) ?? [];
    const user = {role: 'user', content: text};
    const client = local;
    const turn = {};
    pending = turn;
    prompt.value = '';
    bubble(user);
    log.scrollTop = log.scrollHeight;
    status.textContent = 'Pi is thinking…';
    sync();
    try {
      const config = layoutRequest(text, views.get(current.id));
      const answer = config ? {text: 'I opened the ' + showLayout(config).toLowerCase() + ' preview.'}
        : await client.reply({slide: {id: current.id, title: current.title, body: current.body, facts: current.guide?.facts}, messages: [...thread.slice(-4), user]});
      if (local !== client) return;
      const message = {role: 'assistant', content: answer.text || 'The local model returned an empty reply.'};
      threads.set(current.id, [...thread, user, message].slice(-24));
      if (active.id === current.id) drawMessages();
      if (!config) status.textContent = '';
    } catch (error) {
      if (local === client) {
        drawMessages();
        if (active.id === current.id) prompt.value = text;
        status.textContent = error.message;
      }
    } finally {
      if (pending === turn) pending = undefined;
      sync();
      if (!panel.hidden && active.id === current.id && form.contains(document.activeElement)) prompt.focus();
    }
  });

  return {
    open,
    resetPreview,
    select(page, guide) {
      if (active?.id === page.id) return;
      active = {...page, guide};
      contextLabel.textContent = page.title;
      prompt.value = '';
      questions.replaceChildren();
      for (const question of guide?.questions ?? []) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = question;
        button.addEventListener('click', () => {
          prompt.value = question;
          sync();
          if (state === 'ready') prompt.focus();
          else if (state === 'idle') start.focus();
        });
        questions.append(button);
      }
      questions.hidden = !questions.childElementCount;
      if (state === 'ready') status.textContent = pending ? 'Pi is finishing a reply for another slide.' : '';
      drawMessages();
      drawPreview();
      sync();
    },
  };
}
