const ADDRESS = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_KEY;
const SESSION = `sb-${new URL(ADDRESS).hostname.split('.')[0]}-auth-token`;
const CACHE = 'tomshop';
const DAY = 60 * 60 * 24;
const SIZES = [320, 640, 1200]; // made by scripts/sync.mjs

const get = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

// The last visit's data, so the page can draw before anything is fetched. Removed on sign-out.
const last = { ...get(CACHE) };
const keep = (change) => {
  Object.assign(last, change);
  try {
    localStorage.setItem(CACHE, JSON.stringify(last));
  } catch { /* full or blocked: the next visit just loads normally */ }
};
const forget = () => {
  for (const key of Object.keys(last)) delete last[key];
  localStorage.removeItem(CACHE);
};
export const saved = () => (last.items && last.marks ? last : null);

// With last time's data on screen, checking for changes can wait until the photos are in.
const settled = () => new Promise((done) => {
  if (!saved() || document.readyState === 'complete') done();
  else window.addEventListener('load', done, { once: true });
});

// The Supabase library is most of the code, so it loads only once it is needed.
let client;
let tell = () => {};
const connect = () => {
  client ??= import('@supabase/supabase-js').then(({ createClient }) => {
    const db = createClient(ADDRESS, KEY, { auth: { storageKey: SESSION } });
    db.auth.onAuthStateChange((_event, session) => {
      if (!session) forget();
      tell(session?.user.id ?? null);
    });
    return db;
  });
  client.catch(() => { client = undefined; });
  return client;
};

const rows = async (query) => {
  const { data, error } = await query;
  if (error) throw error;
  return data;
};

export const auth = {
  // Who was signed in last time. Supabase confirms or corrects it as soon as it has loaded.
  user: () => get(SESSION)?.user?.id ?? null,
  watch(onUser) {
    tell = onUser;
    if (auth.user()) settled().then(connect).catch(() => {});
    return () => { tell = () => {}; };
  },
  warm: () => { connect().catch(() => {}); },
  signIn: async (email, password) => {
    const { error } = await (await connect()).auth.signInWithPassword({ email, password });
    if (error) throw error;
  },
  signOut: async () => (await connect()).auth.signOut({ scope: 'local' }),
};

const small = (img, width) => img.replace(/\.\w+$/, `-${width}.avif`);

// Photos are private, so each needs a signed address. They are reused while they last, which
// also lets the browser reuse the photos themselves.
async function addresses(db, paths) {
  const now = Date.now() / 1000;
  const have = Object.fromEntries(Object.entries(last.signed || {}).filter(([, s]) => s.until > now + DAY));
  const need = paths.filter((p) => !have[p]);
  if (need.length) {
    for (const s of await rows(db.storage.from('picks').createSignedUrls(need, 7 * DAY))) {
      if (s.signedUrl) have[s.path] = { url: s.signedUrl, until: now + 7 * DAY };
    }
  }
  return have;
}

export async function load() {
  await settled();
  const db = await connect();
  const [items, shops] = await Promise.all([
    rows(db.from('items').select('*')),
    rows(db.from('shops').select('*').order('pos')),
  ]);
  // By number: as text, item-100 would come before item-11.
  items.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  const pictured = items.filter((i) => i.img);
  const signed = await addresses(db, pictured.flatMap((i) => SIZES.map((w) => small(i.img, w))));
  // A photo whose smaller copies aren't there yet shows as it is.
  const bare = pictured.filter((i) => !signed[small(i.img, SIZES[0])]).map((i) => i.img);
  if (bare.length) Object.assign(signed, await addresses(db, bare));
  const data = {
    items: items.map((i) => {
      const pics = i.img ? SIZES.map((w) => [w, signed[small(i.img, w)]?.url]).filter(([, url]) => url) : [];
      if (!pics.length && signed[i.img]) pics.push([1400, signed[i.img].url]);
      return { ...i, pics };
    }),
    shops,
  };
  keep({ ...data, signed });
  return data;
}

export function watchMarks(onMarks, onError) {
  let gone = false;
  const read = () => settled().then(connect)
    .then((db) => rows(db.from('marks').select('item_id, v, note')))
    .then((list) => {
      if (gone) return;
      const marks = Object.fromEntries(list.map((m) => [m.item_id, { v: m.v, note: m.note }]));
      keep({ marks });
      onMarks(marks);
    })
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

export async function saveMark(item, { v, note }) {
  const db = await connect();
  await rows(db.from('marks').upsert({ item_id: item.id, v, note }));
  keep({ marks: { ...last.marks, [item.id]: { v, note } } });
}
