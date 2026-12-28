export function Picture({ item, sizes, eager }) {
  const { pics } = item;
  if (!pics.length) return <b>{item.title}</b>;
  return (
    <img src={pics[Math.min(1, pics.length - 1)][1]} srcSet={pics.map(([w, url]) => `${url} ${w}w`).join(', ')} sizes={sizes}
      alt="" loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} />
  );
}

export function Verdict({ item, value, choose, disabled }) {
  return (
    <div className="verdict">
      {[['keep', 'Keep'], ['bin', 'Bin']].map(([v, label]) => (
        <button key={v} type="button" className={v} aria-pressed={value === v} aria-label={`${label} ${item.title}`}
          disabled={disabled} onClick={() => choose(item, v)}>{label}</button>
      ))}
    </div>
  );
}

export default function Card({ item, style, children }) {
  return (
    <article style={style}>
      <a href={`#${item.id}`} title={item.title}>
        <span className="pic"><Picture item={item} sizes="(max-width: 640px) 48vw, 310px" /></span>
        <span className="caption">
          <h2>{item.title}</h2>
          {item.price && <span className="price">{item.price}</span>}
        </span>
      </a>
      {children}
    </article>
  );
}
