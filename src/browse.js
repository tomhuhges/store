export const PRICES = [
  { id: 'any', label: 'Any price', test: () => true },
  { id: 'u50', label: 'Under £50', test: (n) => n !== null && n < 50 },
  { id: 'u150', label: '£50 to £150', test: (n) => n !== null && n >= 50 && n <= 150 },
  { id: 'o150', label: 'Over £150', test: (n) => n !== null && n > 150 },
];

export const SORTS = [
  { id: 'new', label: 'Newest first' },
  { id: 'low', label: 'Cheapest first' },
  { id: 'high', label: 'Dearest first' },
];

// Places, films and things to read have no price. They get their own section.
export const forSale = (item) => Boolean(item.price);

// "from £209", "£115 + VAT" and "£1,250" all need to sort as numbers.
export function priceOf(item) {
  const found = /£\s*([\d,]+(?:\.\d+)?)/.exec(item.price || '');
  return found ? Number(found[1].replace(/,/g, '')) : null;
}

export function browse(items, { q, cat, price, sort }) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const band = PRICES.find((p) => p.id === price) || PRICES[0];
  const out = items.filter((i) => {
    const text = `${i.title} ${i.cat} ${i.source} ${i.why}`.toLowerCase();
    return (!cat || i.cat === cat) && band.test(priceOf(i)) && words.every((w) => text.includes(w));
  });
  if (sort === 'new') return out;
  const dir = sort === 'low' ? 1 : -1;
  // Things with no price go last either way.
  return out.sort((a, b) => {
    const [x, y] = [priceOf(a), priceOf(b)];
    if (x === null || y === null) return (x === null) - (y === null);
    return dir * (x - y);
  });
}
