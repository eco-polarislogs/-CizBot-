import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { io } from 'socket.io-client';
import { startServer } from '../server/index.js';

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
  room.tick(room.until + 1);
  const got = once(b, 'ink');
  a.emit('ink', { p: [[10, 20], [30, 40]], new: true });
  assert.deepEqual((await got)[0], { p: [[10, 20], [30, 40]], new: true });
  a.close(); b.close();
});

test('sayfa, model ve QR adresi sunulur', async () => {
  assert.equal((await fetch(url)).status, 200);
  assert.equal((await (await fetch(`${url}/model/model.json`)).json()).words.length, 332);
  const r = await (await fetch(`${url}/api/adres?oda=1234`)).json();
  assert.ok(r.url.endsWith('?oda=1234') && r.qr.startsWith('data:image/png'));
});
