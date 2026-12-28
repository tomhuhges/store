import { Picture } from './Card.jsx';

const DAY = 864e5;
const START = Date.UTC(2026, 11, 28);

// One kept thing shown large, a different one each day.
export default function Today({ items }) {
  const pool = items.filter((i) => i.src);
  if (!pool.length) return null;
  const item = pool[Math.floor((Date.now() - START) / DAY) % pool.length];
  return (
    <a className="today" href={`#${item.id}`} style={{ backgroundImage: `url(${JSON.stringify(item.src)})` }}>
      <Picture item={item} />
      <span className="panel">
        <span className="small">Today</span>
        <h2>{item.title}</h2>
        <span>{item.why}</span>
        <span className="small">{[item.price, item.source].filter(Boolean).join(', ')}</span>
      </span>
    </a>
  );
}
