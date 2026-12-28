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

export default function Card({ item, style, children }) {
  return (
    <article style={style}>
      <a href={`#${item.id}`} title={item.title}>
        <span className="pic"><Picture item={item} /></span>
        <span className="caption">
          <h2>{item.title}</h2>
          {item.price && <span className="price">{item.price}</span>}
        </span>
      </a>
      {children}
    </article>
  );
}
