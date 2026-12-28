import { useEffect, useRef, useState } from 'react';
import { Picture, Verdict } from './Card.jsx';

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' });
const added = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return day.format(new Date(y, m - 1, d));
};

export default function Detail({ item, mark, setNote, choose, disabled, back, more }) {
  const box = useRef(null);
  const [text, setText] = useState(mark?.note || '');
  const saved = useRef(text);
  const save = useRef(setNote);
  save.current = setNote;

  useEffect(() => { box.current.showModal(); }, []);

  // Save shortly after typing stops, and on close.
  const flush = useRef(() => {});
  flush.current = () => {
    const note = text.trim();
    if (disabled || note === saved.current) return;
    saved.current = note;
    save.current(note);
  };
  useEffect(() => {
    const t = setTimeout(() => flush.current(), 800);
    return () => clearTimeout(t);
  }, [text]);
  useEffect(() => () => flush.current(), []);

  const close = () => { window.location.hash = back; };
  const safe = /^https:\/\//.test(item.url);

  return (
    <dialog ref={box} aria-labelledby="d-title" onClose={close}
      onClick={(e) => { if (e.target === box.current) box.current.close(); }}>
      <div className="detail">
        <div className="pic" style={{ '--ratio': 1 / (item.ratio || 1) }}><Picture item={item} sizes={`(max-width: 640px) min(88vw, ${(56 / (item.ratio || 1)).toFixed(1)}vh), min(520px, ${(78 / (item.ratio || 1)).toFixed(1)}vh)`} eager /></div>
        <div className="info">
          <button type="button" className="close" onClick={() => box.current.close()}>Close</button>
          <h2 id="d-title">{item.title}</h2>
          <p className="meta">{item.price && <strong>{item.price}</strong>} {item.source}</p>
          <p>{item.why}</p>
          {safe && <a className="go" href={item.url} target="_blank" rel="noopener">{item.price ? 'See it at' : 'Open'} {item.source}</a>}
          <Verdict item={item} value={mark?.v} choose={choose} disabled={disabled} />
          <label htmlFor="note">Your note</label>
          <textarea id="note" rows="2" maxLength={300} value={text} disabled={disabled}
            onChange={(e) => setText(e.target.value)} placeholder="Why, or why not? It helps the next picks." />
          <p className="small">{item.price ? 'Price checked' : 'Added'} {added(item.added)}.</p>
        </div>
      </div>
      {more.length > 0 && (
        <section className="more">
          <h3>Also kept in {item.cat}</h3>
          <div>{more.map((m) => (
            <a key={m.id} href={`#${m.id}`}><span className="pic"><Picture item={m} sizes="(max-width: 640px) 45vw, 250px" /></span>{m.title}</a>
          ))}</div>
        </section>
      )}
    </dialog>
  );
}
