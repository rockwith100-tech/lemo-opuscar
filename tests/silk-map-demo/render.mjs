#!/usr/bin/env node
/* Render the map demo frame-by-frame with headless Chromium (SwiftShader WebGL). */
import { chromium } from '/workspace/lemo-opuscar/node_modules/playwright-core/index.mjs';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const ROOT = '/workspace/map-demo';
const W = 1080, H = 1920, FPS = 30, DUR = 11.8;
const EXE = '/home/appuser/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const ENV = {
  ...process.env,
  LD_LIBRARY_PATH: '/tmp/sysroot/usr/lib/x86_64-linux-gnu:/tmp/sysroot/lib/x86_64-linux-gnu',
};
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png' };

const srv = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, buf) => {
    if (e) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
    res.end(buf);
  });
});
await new Promise(r => srv.listen(8791, r));

async function openPage() {
  const b = await chromium.launch({
    executablePath: EXE,
    args: ['--use-angle=swiftshader', '--enable-gpu', '--ignore-gpu-blocklist',
           '--font-render-hinting=none', '--force-color-profile=srgb', '--no-sandbox']
  });
  b.on('disconnected', () => console.log('[browser disconnected]'));
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  p.on('console', m => console.log('[pg]', m.text().slice(0, 200)));
  p.on('requestfailed', r => console.log('[reqfail]', r.url().slice(0, 120), r.failure()?.errorText));
  p.on('response', r => { if (r.status() >= 400) console.log('[http', r.status() + ']', r.url().slice(0, 140)); });
  p.on('pageerror', e => { console.error('[pageerror]', String(e).slice(0, 400)); process.exit(1); });
  await p.goto('http://127.0.0.1:8791/index.html');
  await p.waitForFunction('window.READY !== undefined', { timeout: 60000 });
  await p.evaluate(() => window.READY.then(() => true));
  return { b, p };
}

fs.mkdirSync(path.join(ROOT, 'frames'), { recursive: true });
const N = Math.round(DUR * FPS);
const CHUNK = 100;
for (let c0 = 0; c0 < N; c0 += CHUNK) {
  const { b, p } = await openPage();
  console.log('chunk', c0, 'browser ready');
  for (const t of [c0 / FPS, (c0 + CHUNK / 2) / FPS, Math.min(N - 1, c0 + CHUNK) / FPS]) {
    await p.evaluate(tt => window.drawFrame(tt), t);
    await p.waitForTimeout(700);
  }
  const cEnd = Math.min(N, c0 + CHUNK);
  const todo = [];
  for (let i = c0; i < cEnd; i++) {
    const f = path.join(ROOT, 'frames', `f_${String(i).padStart(4, '0')}.png`);
    if (!fs.existsSync(f) || fs.statSync(f).size < 1000) todo.push(i);
  }
  if (!todo.length) { console.log(`frames ${c0}..${cEnd - 1} already done`); await b.close(); continue; }
  for (const i of todo) {
    const t = i / FPS;
    await p.evaluate(tt => window.drawFrame(tt), t);
    await p.screenshot({ path: path.join(ROOT, 'frames', `f_${String(i).padStart(4, '0')}.png`) });
  }
  console.log(`frames ${c0}..${cEnd - 1} done`);
  await b.close();
}
console.log('all frames done');

// audio: place the three VO lines on the timeline
execFileSync('python3', [path.join(ROOT, 'mix.py')], { stdio: 'inherit' });

const out = path.join(ROOT, 'silk-road-demo.mp4');
execFileSync('/home/appuser/.local/bin/ffmpeg', ['-y',
  '-framerate', String(FPS), '-i', path.join(ROOT, 'frames', 'f_%04d.png'),
  '-i', path.join(ROOT, 'mix.wav'),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '160k', '-shortest', out], { stdio: ['ignore', 'ignore', 'inherit'] });
console.log('WROTE', out);

srv.close();
