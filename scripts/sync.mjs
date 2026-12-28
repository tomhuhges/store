// Sends data/ to Supabase, then writes the current marks back to data/marks.json so the
// next round of picks can learn from them. Runs in GitHub Actions with the secret key.
import { readFile, writeFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY must be set.');

const db = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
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

const have = new Set((await run(db.storage.from('picks').list('img', { limit: 10000 }))).map((f) => `img/${f.name}`));
const photos = items.map((i) => i.img).filter((img) => img && !have.has(img));
for (const img of photos) {
  await run(db.storage.from('picks').upload(img, await readFile(new URL(img, data)), { contentType: 'image/jpeg', upsert: true }));
}

await run(db.from('items').upsert(items));
await run(db.from('shops').upsert(shops.map((s, pos) => ({ ...s, pos }))));

// Only fills in marks the database doesn't have, so a choice made on the site always wins.
const known = new Set(items.map((i) => i.id));
const seed = marks.filter((m) => known.has(m.item_id));
if (seed.length) await run(db.from('marks').upsert(seed, { ignoreDuplicates: true }));

const now = await run(db.from('marks').select('item_id, v, note').order('item_id'));
await writeFile(new URL('marks.json', data), `[\n${now.map((m) => JSON.stringify(m)).join(',\n')}\n]\n`);
console.log(`${items.length} items, ${photos.length} new photos, ${now.length} marks`);
