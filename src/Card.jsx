export function Picture({ item }) {
  return item.src
    ? <img src={item.src} alt="" loading="lazy" />
    : <b>{item.title}</b>;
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

export default function Card({ item, children }) {
  return (
    <article>
      <a href={`#${item.id}`}>
        <span className="pic"><Picture item={item} /></span>
        <h2>{item.title}</h2>
      </a>
      <p className="meta">{item.price && <strong>{item.price}</strong>} {item.source}</p>
      {children}
    </article>
  );
}
