import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import { setTimeout } from 'node:timers/promises';

const router = fileURLToPath(new URL('../router.php', import.meta.url));
const php = process.env.PHP_BIN || 'php';
const servers = [];
let sandbox;
let base;
let second;
const photo = { title: 'Цаст уул', place: 'Төв аймаг', date: '2026-01-02', category: 'nature', tags: 'уул, цас' };
const asJson = value => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) });
const asForm = value => ({ method: 'POST', body: new URLSearchParams(value), redirect: 'manual' });
const origin = 'http://localhost:8000';

async function listen() {
  const reservation = net.createServer();
  reservation.listen(0, '127.0.0.1');
  await once(reservation, 'listening');
  const { port } = reservation.address();
  await new Promise((resolve, reject) => reservation.close(error => error ? reject(error) : resolve()));
  const address = `127.0.0.1:${port}`;
  const local = `http://${address}`;
  const server = spawn(php, ['-S', address, router], {
    env: { ...process.env, LAB14_DATA_FILE: path.join(sandbox, 'photos.json') },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  servers.push(server);
  let error;
  server.on('error', cause => { error = cause; });
  server.stderr.resume();
  for (let i = 0; i < 80; i++) {
    if (error) throw error;
    if (server.exitCode !== null) throw new Error(`PHP server exited: ${server.exitCode}`);
    try {
      const response = await fetch(`${local}/api/photos`);
      if (response.ok) return local;
    } catch {
      await setTimeout(35);
    }
  }
  throw new Error('PHP server did not start.');
}

before(async () => {
  sandbox = await mkdtemp(path.join(tmpdir(), 'lab14-http-'));
  base = await listen();
  second = await listen();
});
after(async () => {
  await Promise.all(servers.map(async server => {
    if (!server.pid || server.exitCode !== null || server.signalCode !== null) return;
    const exited = once(server, 'exit');
    server.kill();
    await exited;
  }));
  if (sandbox) await rm(sandbox, { recursive: true, force: true });
});

test('01 · gallery, CSS and photo are served', async () => {
  const index = await fetch(`${base}/lab14/`);
  assert.equal(index.status, 200);
  assert.match(await index.text(), /PHP зургийн цомог/);
  for (const [asset, type] of [['/shared/style.css', /text\/css/], ['/shared/img/photo1.jpg', /image\/jpeg/]]) {
    assert.match((await fetch(base + asset)).headers.get('content-type'), type);
  }
});
test('02 · list filter and pagination are reflected in JSON', async () => {
  const response = await fetch(`${base}/api/photos?category=city&perPage=1&page=2`);
  assert.equal(response.status, 200);
  const list = await response.json();
  assert.deepEqual([list.total, list.page, list.items[0].id], [2, 2, 1]);
});
test('03 · correct preflight and CORS headers', async () => {
  const response = await fetch(`${base}/api/photos`, { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST' } });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('access-control-allow-origin'), origin);
  assert.equal(response.headers.get('access-control-allow-headers'), 'Content-Type');
  assert.equal(await response.text(), '');
});
test('04 · unknown CORS origin is not echoed', async () => {
  const response = await fetch(`${base}/api/photos`, { headers: { Origin: 'https://example.invalid' } });
  assert.equal(response.headers.get('access-control-allow-origin'), null);
  assert.equal(response.headers.get('vary'), 'Origin');
});
test('05 · 405 includes Allow for both resources', async () => {
  for (const [route, allow] of [['/api/photos', 'GET, POST, OPTIONS'], ['/api/photos/1/like', 'POST, OPTIONS']]) {
    const response = await fetch(base + route, { method: 'DELETE' });
    assert.equal(response.status, 405);
    assert.equal(response.headers.get('allow'), allow);
  }
});
test('06 · missing resource and photo return 404', async () => {
  assert.equal((await fetch(`${base}/api/unknown`)).status, 404);
  assert.equal((await fetch(`${base}/api/photos/900/like`, { method: 'POST' })).status, 404);
});
test('07 · malformed JSON returns 400', async () => {
  const response = await fetch(`${base}/api/photos`, { ...asJson({}), body: '{' });
  assert.equal(response.status, 400);
});
test('08 · invalid photo returns field errors', async () => {
  const response = await fetch(`${base}/api/photos`, asJson({ title: 'x' }));
  assert.equal(response.status, 422);
  assert.ok((await response.json()).errors.title);
});
test('09 · create and retrieve via HTTP', async () => {
  const response = await fetch(`${base}/api/photos`, asJson(photo));
  assert.equal(response.status, 201);
  const created = await response.json();
  assert.equal(created.likes, 0);
  assert.deepEqual(created.tags, ['уул', 'цас']);
  const list = await (await fetch(`${base}/api/photos?q=${encodeURIComponent(photo.title)}`)).json();
  assert.ok(list.items.some(item => item.id === created.id));
});
test('10 · like increments persist on second server', async () => {
  const response = await fetch(`${base}/api/photos/1/like`, { method: 'POST' });
  assert.equal(response.status, 200);
  const changed = await response.json();
  const list = await (await fetch(`${second}/api/photos?perPage=50`)).json();
  assert.equal(list.items.find(item => item.id === 1).likes, changed.likes);
});
test('11 · invalid form is sticky and encodes markup as text', async () => {
  const response = await fetch(`${base}/lab14/submit.php`, asForm({
    ...photo, title: '<b>Миний зураг</b>', date: '2026-02-30'
  }));
  assert.equal(response.status, 422);
  const markup = await response.text();
  assert.match(markup, /&lt;b&gt;Миний зураг&lt;\/b&gt;/);
  assert.doesNotMatch(markup, /<b>Миний зураг<\/b>/);
  assert.match(markup, /value="Төв аймаг"/);
});
test('12 · PRG redirect does not create another photo on GET', async () => {
  const entry = { ...photo, title: 'Намрын мод' };
  const response = await fetch(`${base}/lab14/submit.php`, asForm(entry));
  assert.equal(response.status, 303);
  const location = response.headers.get('location');
  assert.match(location, /^\/lab14\/\?created=\d+$/);
  assert.equal((await fetch(base + location)).status, 200);
  assert.equal((await fetch(base + location)).status, 200);
  const list = await (await fetch(`${base}/api/photos?q=${encodeURIComponent(entry.title)}`)).json();
  assert.equal(list.total, 1);
});
test('13 · private storage is not exposed over HTTP', async () => {
  assert.equal((await fetch(`${base}/lab14/data/seed.json`)).status, 404);
});
test('14 · 24 parallel likes across two PHP servers lose no updates', async () => {
  const read = async () => {
    const result = await (await fetch(`${base}/api/photos?perPage=50`)).json();
    return result.items.find(item => item.id === 1).likes;
  };
  const start = await read();
  const time = performance.now();
  const updates = await Promise.all(Array.from({ length: 24 }, async (_, index) => {
    const host = index % 2 === 0 ? base : second;
    const response = await fetch(`${host}/api/photos/1/like`, { method: 'POST' });
    assert.equal(response.status, 200);
    return (await response.json()).likes;
  }));
  const end = await read();
  assert.equal(end, start + 24);
  assert.equal(new Set(updates).size, 24);
  console.log(`flock: ${start} + 24 = ${end} (${Math.round(performance.now() - time)} ms)`);
});
