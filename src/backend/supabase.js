import { createClient } from '@supabase/supabase-js';

const db = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY);
const DAY = 60 * 60 * 24;

const rows = async (query) => {
  const { data, error } = await query;
  if (error) throw error;
  return data;
};

export const auth = {
  watch(onSession) {
    const { data } = db.auth.onAuthStateChange((_event, session) => onSession(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  },
  signIn: async (email, password) => {
    const { error } = await db.auth.signInWithPassword({ email, password });
    if (error) throw error;
  },
  signOut: () => db.auth.signOut({ scope: 'local' }),
};

export async function load() {
  const [items, shops] = await Promise.all([
    rows(db.from('items').select('*').order('id')),
    rows(db.from('shops').select('*').order('pos')),
  ]);
  const paths = items.map((i) => i.img).filter(Boolean);
  const signed = paths.length ? await rows(db.storage.from('picks').createSignedUrls(paths, DAY)) : [];
  const src = new Map(signed.map((s) => [s.path, s.signedUrl]));
  return { items: items.map((i) => ({ ...i, src: src.get(i.img) || '' })), shops };
}

export function watchMarks(onMarks, onError) {
  let gone = false;
  const read = () => rows(db.from('marks').select('item_id, v, note'))
    .then((list) => { if (!gone) onMarks(Object.fromEntries(list.map((m) => [m.item_id, { v: m.v, note: m.note }]))); })
    .catch(() => { if (!gone) onError(); });
  // Pick up choices made on another device when coming back to the tab.
  const back = () => { if (document.visibilityState === 'visible') read(); };
  read();
  document.addEventListener('visibilitychange', back);
  return () => {
    gone = true;
    document.removeEventListener('visibilitychange', back);
  };
}

export const saveMark = (item, { v, note }) => rows(db.from('marks').upsert({ item_id: item.id, v, note }));
