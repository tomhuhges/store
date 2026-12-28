export { loadFiles as load } from './files.js';

let db = null;

export const auth = null;

export function watchMarks(onMarks, onError) {
  let stop = () => {};
  let gone = false;
  (async () => {
    const handle = await window.claude?.use?.('db').catch(() => null);
    if (gone) return;
    if (!handle) {
      onError();
      return;
    }
    stop = handle.collection('picks').limit(1000).onSnapshot((snap) => {
      db = handle;
      onMarks(Object.fromEntries(snap.docs.map((d) => [d.id, { v: d.data().v || '', note: d.data().note || '' }])));
    }, onError);
  })();
  return () => {
    gone = true;
    stop?.();
  };
}

export const saveMark = (item, mark) => db.doc(`picks/${item.id}`).set({ title: item.title, category: item.cat, ...mark });
