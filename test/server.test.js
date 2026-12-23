import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { io } from 'socket.io-client';
import { writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readWifi, startServer } from '../server/index.js';

let server, url;
before(async () => { server = await startServer(0, '127.0.0.1'); url = `http://127.0.0.1:${server.port}`; });
after(() => server.close());

test('iki cihaz kodla buluşur, çizim karşıya canlı gider', async () => {
  const a = io(url), b = io(url);
  await Promise.all([once(a, 'connect'), once(b, 'connect')]);
  const { code } = await a.emitWithAck('create', { name: 'Ayşe' });
  assert.match(code, /^\d{4}$/);
  assert.ok((await b.emitWithAck('join', { code: '0000', name: 'Bora' })).error);
  assert.equal((await b.emitWithAck('join', { code, name: 'Bora' })).code, code);
  const choosing = new Promise(ok => a.on('state', s => s.phase === 'choose' && ok(s)));
  a.emit('start');
  assert.equal((await choosing).choices.length, 3);
  const room = server.rooms.get(code);
  room.choose(room.drawer, 0);
  room.until = 0; // hazırlık süresini atla
  await new Promise(ok => setTimeout(ok, 250));
  assert.equal(room.phase, 'draw');
  const got = once(b, 'ink');
  a.emit('ink', { p: [[10, 20], [30, 40]], new: true, c: 3 });
  assert.deepEqual((await got)[0], { p: [[10, 20], [30, 40]], new: true, c: 3 });
  a.close(); b.close();
});

test('sayfa, model ve QR adresi sunulur', async () => {
  assert.equal((await fetch(url)).status, 200);
  assert.equal((await (await fetch(`${url}/model/model.json`)).json()).words.length, 332);
  const r = await (await fetch(`${url}/api/adres?oda=1234`)).json();
  assert.ok(r.url.endsWith('?oda=1234') && r.qr.startsWith('data:image/png'));
});

test('kopan oyuncu anahtarıyla aynı koltuğa döner, anahtarsız dönemez', async () => {
  const a = io(url, { forceNew: true });
  await once(a, 'connect');
  const { code, key } = await a.emitWithAck('create', { name: 'Ayşe' });
  a.disconnect();
  const b = io(url, { forceNew: true });
  await once(b, 'connect');
  assert.ok((await b.emitWithAck('resume', { key: 'uydurma' })).error);
  const state = once(b, 'state');
  assert.equal((await b.emitWithAck('resume', { key })).code, code);
  const [s] = await state;
  assert.equal(s.players.length, 1);
  assert.equal(JSON.stringify(s).includes(key), false, 'gizli anahtar başkalarına gitmez');
  b.close();
});

test('kod denemesi yavaşlatılır, yabancı site bağlanamaz', async () => {
  const a = io(url, { forceNew: true });
  await once(a, 'connect');
  let last;
  for (let i = 0; i < 14; i++) last = await a.emitWithAck('join', { code: '0000', name: 'x' });
  assert.match(last.error, /Çok deneme/);
  a.close();
  const evil = io(url, { forceNew: true, reconnection: false, extraHeaders: { origin: 'https://kotu.example' } });
  await once(evil, 'connect_error');
  evil.close();
});

test('wifi.txt telefonların anladığı QR metnine çevrilir', async () => {
  const file = join(tmpdir(), `wifi-${process.pid}.txt`);
  await writeFile(file, '\uFEFFSergi;Ağı\r\npar:ola\r\n');
  assert.deepEqual(await readWifi(file), { ad: 'Sergi;Ağı', code: 'WIFI:T:WPA;S:Sergi\\;Ağı;P:par\\:ola;;' });
  assert.equal(await readWifi(`${file}.yok`), null);
});

test('APK yayınlanmadıysa bağlantı verilmez, sunucu yine yanıt verir', async () => {
  const { url: apk } = await (await fetch(`${url}/api/apk`)).json();
  assert.ok(apk === null || apk.endsWith('.apk'));
});
