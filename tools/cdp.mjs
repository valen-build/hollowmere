// A tiny harness for the dev tools: serves game/ over HTTP and drives a headless Chrome through
// the DevTools protocol (Node 22's built-in WebSocket, nothing to install).
import { spawn } from 'node:child_process';
import { createReadStream, mkdtempSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };

/** Serves `root` on a free port of 127.0.0.1; resolves to { url, close }. */
export function serveDir(root) {
  const base = resolve(root);
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = resolve(join(base, normalize(path.endsWith('/') ? `${path}index.html` : path)));
    if (file !== base && !file.startsWith(base + sep)) return res.writeHead(403).end();
    try {
      if (!statSync(file).isFile()) throw new Error('not a file');
    } catch {
      return res.writeHead(404).end();
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(file).pipe(res);
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done({ url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })));
}

/** Launches headless Chrome at width x height; resolves to a page session { send, on, close }. */
export async function launchChrome(chromePath, width, height) {
  const profile = mkdtempSync(join(tmpdir(), 'hollowmere-chrome-'));
  const proc = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', `--window-size=${width},${height}`, '--hide-scrollbars', '--force-device-scale-factor=1', '--mute-audio', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((done, fail) => {
    let text = '';
    const timer = setTimeout(() => fail(new Error('Chrome did not start')), 20000);
    proc.stderr.on('data', (chunk) => {
      text += chunk;
      const match = text.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) {
        clearTimeout(timer);
        done(match[1]);
      }
    });
  });
  const port = new URL(wsUrl).port;
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((target) => target.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((done) => ws.addEventListener('open', done, { once: true }));
  let nextId = 1;
  const waiting = new Map();
  const listeners = new Map();
  ws.addEventListener('message', (message) => {
    const data = JSON.parse(message.data);
    if (data.id && waiting.has(data.id)) {
      const { done, fail } = waiting.get(data.id);
      waiting.delete(data.id);
      if (data.error) fail(new Error(data.error.message));
      else done(data.result);
    } else if (data.method && listeners.has(data.method)) for (const fn of listeners.get(data.method)) fn(data.params);
  });
  const send = (method, params = {}) => new Promise((done, fail) => {
    const id = nextId++;
    waiting.set(id, { done, fail });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const on = (method, fn) => listeners.set(method, [...(listeners.get(method) ?? []), fn]);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  return {
    send,
    on,
    /** Evaluates `expression` in the page and returns its value. */
    async evaluate(expression) {
      const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
      return result.result.value;
    },
    async waitFor(expression, timeoutMs = 15000) {
      const until = Date.now() + timeoutMs;
      while (Date.now() < until) {
        if (await this.evaluate(expression).catch(() => false)) return true;
        await new Promise((r) => setTimeout(r, 50));
      }
      throw new Error(`timed out waiting for ${expression}`);
    },
    close() {
      ws.close();
      proc.kill('SIGKILL');
      setTimeout(() => rmSync(profile, { recursive: true, force: true }), 300);
    },
  };
}
