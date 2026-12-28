import { preload } from 'react-dom';

const DAY = 864e5;
const START = Date.UTC(2026, 11, 28);

// The smallest copy that still fills the band, which is as tall as app.css makes it.
function fit({ pics, ratio }) {
  const tall = window.innerWidth <= 640 ? 240 : Math.min(600, Math.max(380, window.innerHeight * 0.58));
  const wide = (tall / (ratio || 1)) * Math.min(window.devicePixelRatio, 2);
  return (pics.find(([w]) => w >= wide) || pics[pics.length - 1])[1];
}

// One kept thing shown large, a different one each day.
export default function Today({ items, covered }) {
  const pool = items.filter((i) => i.pics.length);
  if (!pool.length) return null;
  const item = pool[Math.floor((Date.now() - START) / DAY) % pool.length];
  const photo = fit(item);
  if (!covered) preload(photo, { as: 'image', fetchPriority: 'high' });
  return (
    <a className="today" href={`#${item.id}`} style={{ backgroundImage: `url(${JSON.stringify(photo)})` }}>
      <span className="panel">
        <span className="small">Today</span>
        <h2>{item.title}</h2>
        <span>{item.why}</span>
        <span className="small">{[item.price, item.source].filter(Boolean).join(', ')}</span>
      </span>
    </a>
  );
}
