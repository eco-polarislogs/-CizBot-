// Sunucu bağlantısı. Sunucu yoksa oyun tek başına çalışmayı sürdürür.
import '../vendor/socket.io.min.js';
import { SERVER } from './config.js';

const listeners = new Map();
const tell = (event, data) => { for (const fn of listeners.get(event) ?? []) fn(data); };
export const link = {
  socket: null, up: false, world: null,
  on(event, fn) { listeners.set(event, [...(listeners.get(event) ?? []), fn]); },
  send(event, ...args) { if (link.up) link.socket.emit(event, ...args); },
  /** Yanıt bekler; yanıt gelmezse null döner */
  ask(event, msg) {
    if (!link.up) return Promise.resolve(null);
    return new Promise(ok => link.socket.timeout(6000).emit(event, msg, (error, reply) => ok(error ? null : reply)));
  },
  url: path => `${SERVER}${path}`,
};

/** Sunucu bu sayfayı sunan yerde mi, diye sessizce bakar */
export async function connect() {
  try {
    const res = await fetch(link.url('/saglik'), { cache: 'no-store' });
    if (!res.ok || !(await res.json()).ok) return;
  } catch {
    if (SERVER) setTimeout(connect, 15_000); // telefon uygulaması: internet gelince bağlanır
    return;
  }
  link.socket = globalThis.io(SERVER || undefined, { transports: ['websocket', 'polling'], reconnectionDelayMax: 4000 });
  link.socket.on('connect', () => { link.up = true; tell('up'); });
  link.socket.on('disconnect', () => { link.up = false; tell('down'); });
  link.socket.on('world', w => { link.world = w; });
  link.socket.onAny((event, data) => tell(event, data));
}

/** Sunucu uzakta ve henüz yanıt vermedi (ücretsiz sunucu uyandırılıyor olabilir) */
export const waking = () => !link.up && (Boolean(SERVER) || location.protocol === 'https:') && navigator.onLine;

export async function address(code = '') {
  try { return await (await fetch(link.url(`/api/adres?oda=${code}`))).json(); } catch { return null; }
}
