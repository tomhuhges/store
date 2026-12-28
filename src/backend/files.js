// Reads data/ straight from the dev server.
const json = (name) => fetch(`./${name}`).then((r) => {
  if (!r.ok) throw new Error(name);
  return r.json();
});

export async function loadFiles() {
  const [items, shops] = await Promise.all([json('items.json'), json('shops.json')]);
  return { items: items.map((i) => ({ ...i, pics: i.img ? [[1400, `./${i.img}`]] : [] })), shops };
}
