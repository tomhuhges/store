// Fetches the full-size photo for any pick that has a "photo" address but no file in
// data/photos/ yet, and points its "img" at the result. Kept whole, not cropped: the grid
// crops in CSS. A photo that can't be fetched is reported and the pick keeps what it had.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const data = new URL('../data/', import.meta.url);
const file = new URL('items.json', data);
const items = JSON.parse(await readFile(file, 'utf8'));
await mkdir(new URL('photos/', data), { recursive: true });

async function fetchPhoto(item) {
  const res = await fetch(item.photo, {
    headers: { 'user-agent': 'Mozilla/5.0', accept: 'image/jpeg,image/png,image/webp,image/*;q=0.8' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  let image = sharp(await sharp(Buffer.from(await res.arrayBuffer())).rotate().toBuffer());
  // twentytwentyone puts the product at the right of a wide white picture.
  const { width, height } = await image.metadata();
  if (item.crop === 'right' && width > height) image = image.extract({ left: width - height, top: 0, width: height, height });
  const name = `photos/${item.id.replace('item-', '')}.jpg`;
  const out = await image.flatten({ background: '#fff' })
    .resize({ width: 1400, height: 1400, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(new URL(name, data).pathname);
  item.img = name;
  item.ratio = Number((out.height / out.width).toFixed(3));
  console.log(`${item.id} ${out.width}x${out.height}`);
}

const todo = items.filter((i) => i.photo && !i.img?.startsWith('photos/'));
await Promise.all(todo.map((i) => fetchPhoto(i).catch((e) => console.log(`::warning::${i.id} photo not fetched: ${e.message}`))));

// The layout needs each photo's shape before it loads.
for (const item of items.filter((i) => i.img && !i.ratio)) {
  const { width, height } = await sharp(new URL(item.img, data).pathname).metadata();
  item.ratio = Number((height / width).toFixed(3));
}
await writeFile(file, `[\n${items.map((i) => JSON.stringify(i)).join(',\n')}\n]\n`);
