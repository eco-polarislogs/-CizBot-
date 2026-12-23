// Oyunu uygulama paketine kopyalar ve canlı sunucunun adresini yazar.
// Kullanım (PowerShell):  $env:SUNUCU="https://cizbot.onrender.com"; npm run guncelle
import { cp, rm, writeFile } from 'node:fs/promises';

const server = (process.env.SUNUCU ?? '').replace(/\/$/, '');
if (server && !/^https:\/\/[^/]+$/.test(server)) throw new Error('SUNUCU adresi https:// ile başlamalı ve yalnızca alan adını içermeli.');
await rm('www', { recursive: true, force: true });
await cp('../public', 'www', { recursive: true });
await rm('www/sw.js', { force: true }); // dosyalar zaten uygulamanın içinde
await writeFile('www/js/config.js', `export const SERVER = ${JSON.stringify(server)};\n`);
console.log(server ? `Hazır. Online modlar ${server} adresine bağlanacak.` : 'Hazır. SUNUCU verilmedi: yalnızca tek kişilik ve yan yana modlar çalışır.');
