import { useEffect, useRef, useState } from 'react';
import Logo from './Logo.jsx';

const HEIGHT = 48; // matches --bar in app.css

// Phones only: the name and the categories again, once the green list has scrolled away.
export default function PhoneBar({ cats, cat, pick, list, content }) {
  const [past, setPast] = useState(false);
  const [open, setOpen] = useState(false);
  const bar = useRef(null);

  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => {
      const gone = !e.isIntersecting && e.boundingClientRect.top < 0;
      setPast(gone);
      if (!gone) setOpen(false);
    }, { rootMargin: `-${HEIGHT + 1}px 0px 0px` });
    seen.observe(list.current);
    return () => seen.disconnect();
  }, [list]);

  useEffect(() => {
    if (!open) return undefined;
    const key = (e) => { if (e.key === 'Escape') { setOpen(false); bar.current?.querySelector('button').focus(); } };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [open]);

  if (!past) return null;
  const choose = (c) => {
    pick(c);
    setOpen(false);
    // Start of the results, just under this bar.
    requestAnimationFrame(() => window.scrollTo(0, content.current.getBoundingClientRect().top + window.scrollY - HEIGHT));
  };

  return (
    // An open menu covers the page, so a tap outside it lands on the bar itself and only closes it.
    <div className={open ? 'bar open' : 'bar'} ref={bar} onClick={(e) => { if (e.target === bar.current) setOpen(false); }}>
      <a href="#kept" aria-label="Tomshop, back to the top" onClick={() => window.scrollTo(0, 0)}><Logo /></a>
      <button type="button" className="burger" aria-label="Categories" aria-expanded={open} aria-controls="bar-cats" onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={open ? 'M5 5l14 14M19 5L5 19' : 'M3 6h18M3 12h18M3 18h18'} /></svg>
      </button>
      {open && (
        <ul className="cats" id="bar-cats">
          {['', ...cats].map((c) => (
            <li key={c}><button type="button" aria-pressed={cat === c} onClick={() => choose(c)}>{c || 'Everything'}</button></li>
          ))}
        </ul>
      )}
    </div>
  );
}
