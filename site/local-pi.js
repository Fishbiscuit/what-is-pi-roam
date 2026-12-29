export function createLocalPi({ onProgress = () => {} } = {}) {
  let worker;
  let loaded = false;
  let loading;
  let replying = false;
  let sequence = 0;
  let closed = false;
  const pending = new Map();

  function stop(error) {
    worker?.terminate();
    worker = undefined;
    loaded = false;
    for (const request of pending.values()) request.reject(error);
    pending.clear();
  }

  function start() {
    if (closed) throw new DOMException('On-device Pi is closed.', 'AbortError');
    if (typeof Worker !== 'function' || !globalThis.isSecureContext) {
      throw new Error('On-device Pi needs a secure page and browser worker support.');
    }
    const current = new Worker(new URL('./local-pi-worker.js', import.meta.url), { type: 'module' });
    current.onmessage = ({ data }) => {
      if (worker !== current) return;
      const request = pending.get(data.id);
      if (!request) return;
      if (data.type === 'progress') {
        onProgress({ progress: data.progress, text: data.text });
        return;
      }
      pending.delete(data.id);
      if (data.type === 'error') request.reject(new Error(data.message));
      else request.resolve(data.result);
    };
    current.onerror = event => {
      if (worker !== current) return;
      event.preventDefault();
      stop(new Error('The on-device Pi worker stopped. Try loading the model again.'));
    };
    worker = current;
  }

  function send(type, payload) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      pending.set(id, { resolve, reject });
      try {
        worker.postMessage({ type, id, ...payload });
      } catch (error) {
        pending.delete(id);
        reject(error);
      }
    });
  }

  async function load() {
    if (loaded) return;
    if (loading) return loading;
    start();
    loading = send('load').then(() => {
      if (closed) throw new DOMException('On-device Pi is closed.', 'AbortError');
      loaded = true;
    }).catch(error => {
      stop(error);
      throw error;
    }).finally(() => {
      loading = undefined;
    });
    return loading;
  }

  async function complete(type, payload) {
    if (!loaded) throw new Error('Load on-device Pi before asking a question.');
    if (replying) throw new Error('On-device Pi is still answering the previous question.');
    replying = true;
    try {
      return await send(type, payload);
    } finally {
      replying = false;
    }
  }

  function close() {
    closed = true;
    stop(new DOMException('On-device Pi was cancelled.', 'AbortError'));
  }

  return {
    load,
    reply: payload => complete('reply', payload),
    chooseView: text => complete('choose-view', {text}),
    close,
  };
}
