import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import compression from 'compression';
import express from 'express';
import QRCode from 'qrcode';
import { Server } from 'socket.io';
import { createNet } from '../public/js/core/net.js';
import { randomName } from './names.js';
import { Room } from './room.js';
import { World } from './world.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), PUBLIC = join(ROOT, 'public');
// Android uygulaması bu adreslerden bağlanır
const APK = 'https://github.com/eco-polarislogs/-CizBot-/releases/latest/download/cizbot.apk';
const APP_ORIGINS = ['https://localhost', 'capacitor://localhost', 'http://localhost'];

/** Aynı ağdaki cihazların bağlanabileceği IPv4 adresleri; ev/okul ağları önce gelir */
function lanAddresses() {
  const rank = a => (a.startsWith('192.168.') ? 0 : a.startsWith('10.') ? 1 : a.startsWith('172.') ? 2 : 3);
  return Object.entries(networkInterfaces())
    .flatMap(([name, list]) => list.map(n => ({ ...n, virtual: /virtual|vethernet|vmware|docker|wsl|hyper-v|vpn|tap/i.test(name) })))
    .filter(n => n.family === 'IPv4' && !n.internal && !n.address.startsWith('169.254.'))
    .sort((a, b) => a.virtual - b.virtual || rank(a.address) - rank(b.address))
    .map(n => n.address);
}

/** wifi.txt varsa (1. satır ağ adı, 2. satır şifre) sergi ekranında Wi-Fi QR'ı da gösterilir */
export async function readWifi(file = join(ROOT, 'wifi.txt')) {
  try {
    const [ad, sifre = ''] = (await readFile(file, 'utf8')).replace(/^\uFEFF/, '').split(/\r?\n/).map(s => s.trim());
    if (!ad) return null;
    const safe = s => s.replace(/([\\;,:"])/g, '\\$1');
    return { ad, code: `WIFI:T:${sifre ? 'WPA' : 'nopass'};S:${safe(ad)};${sifre ? `P:${safe(sifre)};` : ''};` };
  } catch { return null; }
}

export async function startServer(port = 3000, host = '0.0.0.0', { dataFile = null, publicUrl = process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || '', maxPerIp = Number(process.env.MAX_PER_IP) || 300 } = {}) {
  const net = createNet(JSON.parse(await readFile(join(PUBLIC, 'model/model.json'), 'utf8')));
  const world = await new World(dataFile).load();
  const app = express(), http = createServer(app);
  const allowed = [...APP_ORIGINS, ...(process.env.ALLOWED_ORIGINS ?? '').split(',').filter(Boolean)];
  const io = new Server(http, {
    maxHttpBufferSize: 20_000,
    cors: { origin: allowed },
    // Başka bir site oyuncunun tarayıcısı üzerinden bağlanamasın
    allowRequest: (req, done) => {
      const { origin, host: at } = req.headers;
      let same = !origin || allowed.includes(origin);
      try { same ||= new URL(origin).host === at; } catch { /* bozuk adres reddedilir */ }
      done(null, same);
    },
  });
  const rooms = new Map(), seats = new Map(), sockets = new Map(), perIp = new Map();
  if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);

  app.disable('x-powered-by');
  app.use(compression());
  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
    });
    if (allowed.includes(req.headers.origin)) res.set({ 'Access-Control-Allow-Origin': req.headers.origin, Vary: 'Origin' });
    next();
  });
  app.get('/ekran', (req, res) => res.redirect('/?ekran=1'));
  app.get('/saglik', (req, res) => res.json({ ok: true, oda: rooms.size, oyuncu: io.engine.clientsCount }));
  app.get('/api/adres', async (req, res) => {
    const base = publicUrl.replace(/\/$/, '') || `http://${lanAddresses()[0] ?? 'localhost'}:${http.address().port}`;
    const code = /^\d{4}$/.test(req.query.oda) ? req.query.oda : '';
    const url = code ? `${base}/?oda=${code}` : `${base}/`;
    const draw = text => QRCode.toDataURL(text, { margin: 1, width: 420, color: { dark: '#0b1030' } });
    const wifi = publicUrl ? null : await readWifi();
    res.json({ base, url, yerel: !publicUrl, qr: await draw(url), wifi: wifi && { ad: wifi.ad, qr: await draw(wifi.code) } });
  });
  // APK bağlantısı yalnızca dosya gerçekten yayınlandıysa gösterilir (10 dakikada bir bakılır)
  let apk = null, apkAt = -Infinity;
  app.get('/api/apk', async (req, res) => {
    if (Date.now() - apkAt > 600_000) {
      apkAt = Date.now();
      apk = await fetch(APK, { method: 'HEAD', signal: AbortSignal.timeout(5000) }).then(r => (r.ok ? APK : null), () => null);
    }
    res.json({ url: apk });
  });
  app.use(express.static(PUBLIC, { setHeaders: (res, path) => { if (/sw\.js$|index\.html$/.test(path)) res.set('Cache-Control', 'no-cache'); } }));

  const newCode = () => {
    let code;
    do code = String(1000 + Math.floor(Math.random() * 9000)); while (rooms.has(code));
    return code;
  };
  const announce = () => { io.emit('world', world.view()); world.save(); world.changed = false; };

  io.use((socket, next) => {
    const proxy = process.env.TRUST_PROXY && String(socket.handshake.headers['x-forwarded-for'] ?? '').split(',').at(-1).trim();
    socket.data.ip = proxy || socket.handshake.address;
    const n = perIp.get(socket.data.ip) ?? 0;
    if (n >= maxPerIp) return next(new Error('Çok fazla bağlantı.'));
    perIp.set(socket.data.ip, n + 1);
    socket.once('disconnect', () => {
      const left = perIp.get(socket.data.ip) - 1;
      left > 0 ? perIp.set(socket.data.ip, left) : perIp.delete(socket.data.ip);
    });
    next();
  });

  io.on('connection', socket => {
    let room = null, id = null, key = null, budget = 60, tries = 0, ticket = null;
    const refill = setInterval(() => { budget = 60; tries = Math.max(0, tries - 0.2); }, 1000); // saniyede en fazla 60 mesaj
    const on = (event, fn) => socket.on(event, (...args) => {
      if (--budget < 0) return;
      const reply = typeof args.at(-1) === 'function' ? args.pop() : () => {};
      if (room) room.now = Date.now();
      fn(args[0], reply);
    });
    const sit = (r, playerId, seatKey, reply) => {
      room = r; id = playerId; key = seatKey;
      sockets.set(id, socket);
      reply({ code: r.code, key });
    };
    const seat = () => { const s = { id: randomUUID().slice(0, 8), key: randomUUID() }; return s; };
    const leave = () => {
      if (!room) return;
      room.leave(id);
      seats.delete(key);
      sockets.delete(id);
      room = null;
    };

    on('create', (msg, reply) => {
      leave();
      if (rooms.size >= 500 || ++tries > 12) return reply({ error: 'Biraz bekleyip tekrar dene.' });
      const code = newCode(), s = seat();
      const made = new Room(code, net, (to, event, data) => sockets.get(to)?.emit(event, data), Date.now(), {
        onRound: r => { if (r.humans || r.bots) world.add(r.humans, r.bots, `Oda ${code}: insanlar ${r.humans}, Çizbot ${r.bots}`); },
      });
      rooms.set(code, made);
      sockets.set(s.id, socket);
      made.join(s.id, msg?.name);
      seats.set(s.key, { id: s.id, code });
      sit(made, s.id, s.key, reply);
    });
    on('join', (msg, reply) => {
      // Kod denemesi yaparak odalara girmek engellenir
      if (++tries > 12) return reply({ error: 'Çok deneme yaptın, biraz bekle.' });
      const found = rooms.get(String(msg?.code ?? '').trim());
      if (!found) return reply({ error: 'Bu kodla bir oda bulamadım.' });
      leave();
      const s = seat();
      found.now = Date.now();
      sockets.set(s.id, socket);
      const error = found.join(s.id, msg?.name);
      if (error) { sockets.delete(s.id); return reply({ error }); }
      seats.set(s.key, { id: s.id, code: found.code });
      sit(found, s.id, s.key, reply);
    });
    on('resume', (msg, reply) => {
      const s = seats.get(String(msg?.key)), found = s && rooms.get(s.code);
      if (!found?.players.has(s.id)) return reply({ error: 'Oyun bitmiş ya da süre dolmuş.' });
      const old = sockets.get(s.id);
      found.now = Date.now();
      sit(found, s.id, msg.key, reply);
      if (old && old !== socket) old.disconnect(true); // aynı koltukta iki cihaz olamaz
      found.back(s.id);
    });
    on('level', n => room?.setLevel(id, n));
    on('start', () => room?.start(id));
    on('choose', i => room?.choose(id, i));
    on('ink', msg => room?.draw(id, msg));
    on('wipe', () => room?.clear(id));
    on('guess', i => room?.guess(id, i));
    on('smoke', () => room?.smoke(id));
    on('flag', () => room?.flag(id));
    on('emote', n => room?.emote(id, n));
    on('leave', leave);
    on('run', () => { ticket = world.ticket(Date.now()); });
    on('result', (msg, reply) => { reply(world.finish(ticket, msg, Date.now())); });
    on('nickname', (msg, reply) => reply(randomName()));

    socket.emit('world', world.view());
    socket.on('disconnect', () => {
      clearInterval(refill);
      if (room && sockets.get(id) === socket) { sockets.delete(id); room.now = Date.now(); room.drop(id); }
    });
  });

  let turn = 0;
  const clock = setInterval(() => {
    const now = Date.now();
    // Robotun düşünmesi işlemciyi yorar: bir turda en fazla 25 ms düşünülür, kalan odalar sonraki tura kalır
    const list = [...rooms], first = list.length ? turn++ % list.length : 0, t0 = performance.now();
    for (let i = 0; i < list.length; i++) {
      const [code, r] = list[(first + i) % list.length];
      r.tick(now, performance.now() - t0 < 25);
      if (!r.players.size) rooms.delete(code);
    }
  }, 100);
  const slow = setInterval(() => {
    if (world.changed) announce();
    for (const [k, s] of seats) if (!rooms.get(s.code)?.players.has(s.id)) seats.delete(k);
  }, 1500);
  await new Promise((ok, fail) => { http.once('error', fail); http.listen(port, host, ok); });
  return {
    port: http.address().port, rooms, world,
    close: async () => { clearInterval(clock); clearInterval(slow); await world.save(); await io.close(); },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  try {
    const server = await startServer(port, '0.0.0.0', { dataFile: join(process.env.DATA_DIR || join(ROOT, 'data'), 'dunya.json') });
    console.log(`\n  ÇİZBOT HAZIR\n\n  Bu bilgisayarda:       http://localhost:${port}\n  Sergi ekranı:          http://localhost:${port}/ekran`);
    for (const a of lanAddresses()) console.log(`  Aynı Wi-Fi'de telefon: http://${a}:${port}`);
    console.log('\n  Kapatmak için Ctrl+C\n');
    for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { await server.close(); process.exit(0); });
  } catch (e) {
    console.error(e.code === 'EADDRINUSE' ? `${port} portu dolu. Çizbot zaten açık olabilir.` : e);
    process.exit(1);
  }
}
