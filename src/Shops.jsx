const BRIEF = [
  "Things with an idea in them: odd, graphic or funny, and a bit much. The war rug, the Elvis tapestry, the atom model.",
  "Useful things only when the design is sharp: the Sony clock, the Aalto stool, the Uten.Silo.",
  "New is as welcome as old, and old isn't enough. No tired brown wood, and nothing that is only nostalgic.",
  "No gadget tat, and nothing broken sold as decoration.",
  "Places for their mood, not their nationality. No themes.",
  "Mostly things for the house, about 70% to buy.",
];

export default function Shops({ shops, items, marks }) {
  return (
    <>
    <ul className="shops">
      {shops.map((s) => {
        const from = items.filter((i) => i.source === s.name);
        const kept = from.filter((i) => marks[i.id]?.v === 'keep');
        return (
          <li key={s.url}>
            <h2><a href={s.url} target="_blank" rel="noopener">{s.name}</a></h2>
            <p>{s.about}</p>
            <p className="meta">{from.length ? `${kept.length} of ${from.length} kept` : 'No picks from here yet'}</p>
            <div className="thumbs">
              {kept.slice(0, 5).map((i) => <a key={i.id} href={`#${i.id}`} aria-label={i.title}>{i.pics.length ? <img src={i.pics[0][1]} alt="" loading="lazy" /> : i.title}</a>)}
            </div>
          </li>
        );
      })}
    </ul>
    <section className="brief">
      <h2>What gets picked</h2>
      <ul>{BRIEF.map((b) => <li key={b}>{b}</li>)}</ul>
    </section>
    </>
  );
}
