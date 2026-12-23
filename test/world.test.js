import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { cleanName, isRude } from '../server/names.js';
import { World } from '../server/world.js';

test('gerçekçi sonuç kabul edilir, bilet bir kez kullanılır', () => {
  const w = new World(), t = w.ticket(0), msg = { humans: 5, bots: 3, score: 600, name: 'Ayşe' };
  assert.equal(w.finish(t, msg, 60_000).rank, 1);
  assert.equal(w.finish(t, msg, 60_000), null);
  assert.deepEqual([w.data.humans, w.data.bots], [5, 3]);
});

test('imkânsız sonuçlar reddedilir', () => {
  const w = new World(), ok = { humans: 5, bots: 3, score: 600, name: 'x' };
  assert.equal(w.finish(null, ok, 60_000), null);
  assert.equal(w.finish(w.ticket(0), ok, 3_000), null, 'çok hızlı');
  for (const bad of [{ humans: 1, score: 99_999 }, { humans: 1e9 }, { humans: -4 }, { humans: 1.5 }, { score: NaN }, { humans: '5x' }]) {
    assert.equal(w.finish(w.ticket(0), { ...ok, ...bad }, 60_000), null, JSON.stringify(bad));
  }
  assert.equal(w.data.humans, 0);
});

test('skor diske yazılır, bozuk dosya oyunu durdurmaz', async () => {
  const file = join(await mkdtemp(join(tmpdir(), 'cizbot-')), 'alt', 'dunya.json');
  const w = await new World(file).load();
  w.add(7, 4);
  await w.save();
  assert.equal(JSON.parse(await readFile(file, 'utf8')).humans, 7);
  assert.equal((await new World(file).load()).data.bots, 4);
  await writeFile(file, '{bozuk');
  assert.equal((await new World(file).load()).data.humans, 0);
});

test('küfürlü adlar değişir, normal adlar kalır', () => {
  for (const n of ['amk', 'S1kt1r', 'orrrospu', 'a q', 'F.u.c.k']) assert.ok(isRude(n), n);
  for (const n of ['Ayşe', 'Şamil', 'Kemal', 'İpek', 'Sıla', 'Amine', 'Pikachu', 'Gökçe', 'Osman', 'Picasso', 'Işık', 'Göktuğ', 'Hasan 2']) assert.equal(cleanName(n), n);
  assert.equal(cleanName('<b>Bora</b>'), 'bBorab');
  assert.ok(cleanName('').length > 3);
});
