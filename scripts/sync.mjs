// Sends data/ to Supabase, then writes the current marks back to data/marks.json so the
// next round of picks can learn from them. Runs in GitHub Actions with the secret key.
import { readFile, stat, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { createClient } from '@supabase/supabase-js';

const { VITE_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
if (!url || !key) throw new Error('VITE_SUPABASE_URL and SUPABASE_SECRET_KEY must be set.');

const SIZES = [320, 640, 1200]; // the same list is in src/backend/supabase.js
const HEAVY = 45_000; // bytes, for the 640 copy that phones show large
const db = createClient(url, key, { auth: { persistSession: false } });
const data = new URL('../data/', import.meta.url);
const json = async (name) => JSON.parse(await readFile(new URL(name, data), 'utf8'));
const run = async (query) => {
  const { data: result, error } = await query;
  if (error) throw error;
  return result;
};

const items = await json('items.json');
const shops = await json('shops.json');
const marks = await json('marks.json');

// Compared by size, so a replaced photo is sent again.
const have = new Map();
for (const folder of ['img', 'photos']) {
  for (const f of await run(db.storage.from('picks').list(folder, { limit: 10000 }))) have.set(`${folder}/${f.name}`, f.metadata?.size);
}
const send = (path, body, contentType) => run(db.storage.from('picks').upload(path, body, { contentType, cacheControl: '31536000', upsert: true }));
const small = (img, width) => img.replace(/\.\w+$/, `-${width}.avif`);
const photos = [];
for (const { img } of items) {
  if (!img) continue;
  const changed = have.get(img) !== (await stat(new URL(img, data))).size;
  if (changed || SIZES.some((w) => !have.has(small(img, w))) || have.get(small(img, 640)) > HEAVY) photos.push({ img, changed });
}
// Smaller copies go first: a photo counts as sent once the original is there.
for (const { img, changed } of photos) {
  const original = await readFile(new URL(img, data));
  for (const w of SIZES) {
    let copy;
    // Very busy photos, like gravel or woven rugs, need a lower quality to load fast on a phone.
    for (const quality of [55, 45, 38, 32, 26]) {
      copy = await sharp(original).resize({ width: w, withoutEnlargement: true }).avif({ quality, effort: 3 }).toBuffer();
      if (w !== 640 || copy.length <= HEAVY) break;
    }
    await send(small(img, w), copy, 'image/avif');
  }
  if (changed) await send(img, original, 'image/jpeg');
}

await run(db.from('items').upsert(items.map(({ photo, crop, ...item }) => item)));
await run(db.from('shops').upsert(shops.map((s, pos) => ({ ...s, pos }))));

// Only fills in marks the database doesn't have, so a choice made on the site always wins.
const known = new Set(items.map((i) => i.id));
const seed = marks.filter((m) => known.has(m.item_id));
if (seed.length) await run(db.from('marks').upsert(seed, { ignoreDuplicates: true }));

const now = await run(db.from('marks').select('item_id, v, note').order('item_id'));
await writeFile(new URL('marks.json', data), `[\n${now.map((m) => JSON.stringify(m)).join(',\n')}\n]\n`);
console.log(`${items.length} items, ${photos.length} new photos, ${now.length} marks`);
