import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { load as loadData, saved } from '#backend';
import { useMarks } from './useMarks.js';
import { browse, forSale, PRICES, SORTS } from './browse.js';
import Card, { Verdict } from './Card.jsx';
import Detail from './Detail.jsx';
import Logo from './Logo.jsx';
import Masonry from './Masonry.jsx';
import PhoneBar from './PhoneBar.jsx';
import Shops from './Shops.jsx';
import Today from './Today.jsx';

const VIEWS = ['kept', 'look', 'new', 'binned', 'shops'];
const START = { q: '', cat: '', price: 'any', sort: 'new' };

function useHash() {
  const [hash, setHash] = useState(() => window.location.hash.slice(1));
  useEffect(() => {
    const read = () => setHash(window.location.hash.slice(1));
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  return hash;
}

export default function App({ signOut }) {
  const [items, setItems] = useState(() => (saved()?.items || []).toReversed());
  const [shops, setShops] = useState(() => saved()?.shops || []);
  const [load, setLoad] = useState(() => (saved() ? 'ready' : 'loading'));
  const [filters, setFilters] = useState(START);
  const [last, setLast] = useState(null); // the latest choice, for undo
  const { marks, mark, status, error } = useMarks(items);
  const hash = useHash();

  useEffect(() => {
    loadData()
      .then((data) => { setItems(data.items.toReversed()); setShops(data.shops); setLoad('ready'); })
      .catch(() => setLoad((l) => (l === 'ready' ? l : 'failed')));
  }, []);

  // An open item sits on top of whichever view was showing.
  const under = useRef('kept');
  if (VIEWS.includes(hash)) under.current = hash;
  const view = under.current;
  const open = items.find((i) => i.id === hash);
  const list = useRef(null);
  const content = useRef(null);

  const groups = useMemo(() => {
    const g = { kept: [], look: [], new: [], binned: [] };
    for (const i of items) g[{ keep: forSale(i) ? 'kept' : 'look', bin: 'binned' }[marks[i.id]?.v] || 'new'].push(i);
    return g;
  }, [items, marks]);

  const pool = groups[view] || [];
  const cats = [...new Set(pool.map((i) => i.cat))].sort();
  const cat = cats.includes(filters.cat) ? filters.cat : '';
  const priced = view !== 'look'; // nothing there has a price to filter or sort by
  const price = priced ? filters.price : 'any';
  const shown = browse(pool, { ...filters, cat, price, sort: priced ? filters.sort : 'new' });
  const filtered = filters.q || cat || price !== 'any';
  const judging = view === 'new' || view === 'binned';
  const sections = [
    ['To buy', shown.filter(forSale)],
    ['To read and visit', shown.filter((i) => !forSale(i))],
  ].filter(([, list]) => list.length);
  const ready = load === 'ready' && status !== 'loading';

  const set = (change) => setFilters((f) => ({ ...f, ...change }));
  const choose = (item, v) => {
    const before = marks[item.id]?.v || '';
    const next = before === v ? '' : v;
    mark(item.id, { v: next });
    setLast({ item, before, next });
  };
  useEffect(() => {
    if (!last) return undefined;
    const t = setTimeout(() => setLast(null), 7000);
    return () => clearTimeout(t);
  }, [last]);

  const tabs = [
    ['kept', 'To buy', groups.kept.length],
    ['look', 'To read and visit', groups.look.length],
    ['new', 'New', groups.new.length],
    ['binned', 'Binned', groups.binned.length],
    ['shops', 'Shops', shops.length],
  ];

  return (
    <>
      <header>
        <h1><a href="#kept"><Logo /></a></h1>
        {(ready || load === 'failed') && <nav aria-label="Views">
          Odd, graphic and well-made things, with new picks every Monday and Thursday. See{' '}
          {tabs.map(([id, label, n], at) => (
            <Fragment key={id}>{['', ', ', ', ', ', ', ' and '][at]}<a href={`#${id}`} aria-current={view === id ? 'page' : undefined}>
              {label}{ready && status === 'ready' && <span>{n}</span>}
            </a></Fragment>
          ))}.
        </nav>}
      </header>

      <div className="frame">
      {ready && view !== 'shops' && (
        <aside ref={list}>
          <div className="side">
          <ul className="cats" aria-label="Categories">
            {['', ...cats].map((c) => (
              <li key={c}><button type="button" aria-pressed={cat === c} onClick={() => set({ cat: c })}>{c || 'Everything'}</button></li>
            ))}
          </ul>
          {signOut && <button type="button" onClick={signOut}>Sign out</button>}
          </div>
        </aside>
      )}
      {ready && view !== 'shops' && <PhoneBar cats={cats} cat={cat} pick={(c) => set({ cat: c })} list={list} content={content} />}
      <div className="content" ref={content}>

      {ready && view === 'kept' && !filtered && <Today items={groups.kept} covered={Boolean(open)} />}

      {view !== 'shops' && (
        <div className={priced ? 'tools' : 'tools short'} role="search">
          <input id="q" type="search" value={filters.q} onChange={(e) => set({ q: e.target.value })}
            placeholder="Search things, makers, shops" aria-label="Search" />
          {priced && <>
          <select id="price" value={filters.price} onChange={(e) => set({ price: e.target.value })} aria-label="Price">
            {PRICES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
          <select id="sort" value={filters.sort} onChange={(e) => set({ sort: e.target.value })} aria-label="Order">
            {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          </>}
        </div>
      )}

      <main>
        {status === 'offline' && <p className="alert" role="alert">Your saved choices could not be reached, so nothing can be marked right now. Reload the page to try again.</p>}
        {error && <p className="alert" role="alert">{error}</p>}
        {load === 'failed' && <p className="alert" role="alert">The list did not load. Reload the page to try again.</p>}
        {load !== 'failed' && !ready && <p className="empty">Loading your things…</p>}

        {ready && view === 'shops' && <Shops shops={shops} items={items} marks={marks} />}
        {ready && view !== 'shops' && shown.length > 0 && (
          sections.map(([title, list]) => (
            <section key={title} className="section">
              {judging && <h2>{title}</h2>}
              <Masonry items={list} below={judging ? 54 : 0} render={(i, style) => (
                <Card key={i.id} item={i} style={style}>
                  {judging && <Verdict item={i} value={marks[i.id]?.v} choose={choose} disabled={status !== 'ready'} />}
                </Card>
              )} />
            </section>
          ))
        )}
        {status === 'ready' && ready && view !== 'shops' && shown.length === 0 && (
          <div className="empty">
            {filtered ? (
              <><p>Nothing here matches that.</p><button type="button" onClick={() => setFilters(START)}>Clear search and filters</button></>
            ) : (
              <p>{{ kept: 'Nothing kept yet. Judge a few things under New.', look: 'Nothing kept yet. Judge a few things under New.', new: 'All judged. New picks show up here.', binned: 'Nothing binned.' }[view]}</p>
            )}
          </div>
        )}
      </main>
      </div>
      </div>

      {open && ready && (
        <Detail key={open.id} item={open} mark={marks[open.id]} setNote={(note) => mark(open.id, { note })}
          choose={choose} disabled={status !== 'ready'} back={view}
          more={[...groups.kept, ...groups.look].filter((i) => i.cat === open.cat && i.id !== open.id).slice(0, 4)} />
      )}

      {/* Phones and Shops have no column to put it in. */}
      {signOut && (ready || load === 'failed') && <footer className={ready && view !== 'shops' ? 'narrow' : undefined}><button type="button" onClick={signOut}>Sign out</button></footer>}

      <div className="toast" role="status">
        {last && (
          <p>
            {last.next === 'keep' ? 'Kept' : last.next === 'bin' ? 'Binned' : 'Unmarked'}: {last.item.title}
            <button type="button" onClick={() => { mark(last.item.id, { v: last.before }); setLast(null); }}>Undo</button>
          </p>
        )}
      </div>
    </>
  );
}

