import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import express from 'express';
import QRCode from 'qrcode';
import { Server } from 'socket.io';
import { createNet } from '../public/js/core/net.js';
import { Room } from './room.js';

const PUBLIC = fileURLToPath(new URL('../public', import.meta.url));

/** Aynı ağdaki cihazların bağlanabileceği IPv4 adresleri; ev/okul ağları önce gelir */
function lanAddresses() {
  const rank = a => (a.startsWith('192.168.') ? 0 : a.startsWith('10.') ? 1 : a.startsWith('172.') ? 2 : 3);
  return Object.entries(networkInterfaces())
    .flatMap(([name, list]) => list.map(n => ({ ...n, virtual: /virtual|vethernet|vmware|docker|wsl|hyper-v|vpn|tap/i.test(name) })))
    .filter(n => n.family === 'IPv4' && !n.internal && !n.address.startsWith('169.254.'))
    .sort((a, b) => a.virtual - b.virtual || rank(a.address) - rank(b.address))
    .map(n => n.address);
}

export async function startServer(port = 3000, host = '0.0.0.0') {
  const net = createNet(JSON.parse(await readFile(`${PUBLIC}/model/model.json`, 'utf8')));
  const app = express(), http = createServer(app);
  const io = new Server(http, { maxHttpBufferSize: 20_000 });
  const rooms = new Map();

  app.disable('x-powered-by');
  app.use(express.static(PUBLIC));
  app.get('/api/adres', async (req, res) => {
    const base = `http://${lanAddresses()[0] ?? 'localhost'}:${http.address().port}`;
    const code = /^\d{4}$/.test(req.query.oda) ? req.query.oda : '';
    const url = code ? `${base}/?oda=${code}` : base;
    res.json({ base, url, qr: await QRCode.toDataURL(url, { margin: 1, width: 320, color: { dark: '#0b2b33' } }) });
  });

  const newCode = () => {
    let code;
    do code = String(1000 + Math.floor(Math.random() * 9000)); while (rooms.has(code));
    return code;
  };

  io.on('connection', socket => {
    let room = null, budget = 60;
    const refill = setInterval(() => { budget = 60; }, 1000); // saniyede en fazla 60 mesaj
    const on = (event, fn) => socket.on(event, (...args) => {
      if (--budget < 0) return;
      const reply = typeof args.at(-1) === 'function' ? args.pop() : () => {};
      if (room) { room.now = Date.now(); room.touched = room.now; }
      fn(args[0], reply);
    });
    const leave = () => {
      if (!room) return;
      room.leave(socket.id);
      if (!room.players.size) rooms.delete(room.code);
      room = null;
    };

    on('create', (msg, reply) => {
      leave();
      if (rooms.size >= 200) return reply({ error: 'Sunucu dolu, biraz sonra dene.' });
      const code = newCode(), made = new Room(code, net, (id, event, data) => io.to(id).emit(event, data));
      rooms.set(code, made);
      room = made;
      made.join(socket.id, msg?.name);
      reply({ code });
    });
    on('join', (msg, reply) => {
      const found = rooms.get(String(msg?.code ?? '').trim());
      if (!found) return reply({ error: 'Bu kodla bir oda bulamadım.' });
      if (found === room) return reply({ code: found.code });
      leave();
      const error = found.join(socket.id, msg?.name);
      if (error) return reply({ error });
      room = found;
      reply({ code: found.code });
    });
    on('level', n => room?.setLevel(socket.id, n));
    on('start', () => room?.start(socket.id));
    on('choose', i => room?.choose(socket.id, i));
    on('ink', msg => room?.draw(socket.id, msg));
    on('wipe', () => room?.clear(socket.id));
    on('guess', i => room?.guess(socket.id, i));
    on('leave', leave);
    socket.on('disconnect', () => { clearInterval(refill); leave(); });
  });

  const clock = setInterval(() => { for (const r of rooms.values()) r.tick(Date.now()); }, 100);
  await new Promise((ok, fail) => { http.once('error', fail); http.listen(port, host, ok); });
  return { port: http.address().port, rooms, close: () => { clearInterval(clock); return io.close(); } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  startServer(port).then(() => {
    console.log(`\n  Çizbot hazır!\n\n  Bu bilgisayarda:      http://localhost:${port}`);
    for (const a of lanAddresses()) console.log(`  Aynı Wi-Fi'deki cihaz: http://${a}:${port}`);
    console.log('\n  Kapatmak için Ctrl+C\n');
  }).catch(e => {
    console.error(e.code === 'EADDRINUSE' ? `${port} portu dolu. Başka bir port dene: PORT=3001` : e);
    process.exit(1);
  });
}
