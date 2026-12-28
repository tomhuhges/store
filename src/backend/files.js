async function getJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(path);
  return res.json();
}

// items.json, shops.json and img/ sitting beside the page.
export async function loadFiles() {
  const [items, shops] = await Promise.all([getJson('./items.json'), getJson('./shops.json').catch(() => [])]);
  return { items: items.map((i) => ({ ...i, src: i.img && `./${i.img}` })), shops };
}
