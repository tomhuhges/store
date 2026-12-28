import { useLayoutEffect, useRef, useState } from 'react';

// Picture heights in relation to their width. Extremes are cropped so one tall poster
// can't fill a whole column.
const shape = (item) => Math.min(1.5, Math.max(0.66, item.ratio || 1));

// Lays cards out in even columns, each one going under the shortest column so far. The
// cards stay in their real order in the page, so tabbing and reading aloud still make sense.
export default function Masonry({ items, below = 0, render }) {
  const box = useRef(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const read = () => setWidth(box.current.clientWidth);
    read();
    const watch = new ResizeObserver(read);
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const phone = width < 600;
  const count = phone ? 2 : Math.max(3, Math.min(4, Math.round(width / 300)));
  const gap = phone ? 10 : 16;
  const caption = phone ? 50 : 32;
  const space = phone ? 18 : 24;
  const column = (width - gap * (count - 1)) / count;
  const tops = Array(count).fill(0);

  const placed = width ? items.map((item) => {
    const at = tops.indexOf(Math.min(...tops));
    const picture = Math.round(column * shape(item));
    const style = { left: at * (column + gap), top: tops[at], width: column, '--picture': `${picture}px` };
    tops[at] += picture + caption + below + space;
    return render(item, style);
  }) : null;

  return <div ref={box} className={`masonry${phone ? ' phone' : ''}`} style={{ height: Math.max(...tops) }}>{placed}</div>;
}
