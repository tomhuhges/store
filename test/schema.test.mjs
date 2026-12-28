// Runs supabase/schema.sql in an in-memory Postgres and checks who can see what.
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const OWNER = '00000000-0000-0000-0000-000000000001';
const STRANGER = '00000000-0000-0000-0000-000000000002';
const schema = await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8');

// The parts of Supabase that the schema leans on.
const stub = `
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key, created_at timestamptz default now());
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean);
  create table storage.objects (name text, bucket_id text);
  alter table storage.objects enable row level security;
  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  grant select on storage.objects to anon, authenticated;`;

const db = new PGlite();
await db.exec(stub);
const as = async (role, uid, sql) => {
  await db.exec(`select set_config('test.uid', '${uid}', false); set role ${role}`);
  try {
    return (await db.query(sql)).rows;
  } finally {
    await db.exec('reset role');
  }
};

test('refuses to run before there is an account', async () => {
  await assert.rejects(db.exec(schema), /Add yourself/);
});

test('only the owner can read and mark', async () => {
  await db.exec(`insert into auth.users values ('${OWNER}', '2026-01-01'), ('${STRANGER}', '2026-02-01')`);
  await db.exec(schema);
  await db.exec(schema); // safe to run again
  await as('service_role', '', `insert into items (id, added, cat, title, source, url) values ('item-00', '2026-12-28', 'Art', 'A', 'B', 'https://x')`);
  await db.exec(`insert into storage.objects values ('img/00.jpg', 'picks')`);

  assert.equal((await as('authenticated', OWNER, 'select * from items')).length, 1);
  assert.equal((await as('authenticated', OWNER, 'select * from storage.objects')).length, 1);
  await as('authenticated', OWNER, `insert into marks values ('item-00', 'keep', '') on conflict (item_id) do update set v = excluded.v`);
  await as('authenticated', OWNER, `insert into marks values ('item-00', 'bin', 'no') on conflict (item_id) do update set v = excluded.v, note = excluded.note`);
  assert.deepEqual(await as('authenticated', OWNER, 'select v, note from marks'), [{ v: 'bin', note: 'no' }]);

  for (const table of ['items', 'marks', 'shops', 'storage.objects']) {
    assert.equal((await as('authenticated', STRANGER, `select * from ${table}`)).length, 0);
  }
  await assert.rejects(as('authenticated', STRANGER, `insert into marks values ('item-00', 'keep', '')`), /row-level security/);
  await assert.rejects(as('authenticated', OWNER, 'delete from items'), /permission denied/);
  await assert.rejects(as('authenticated', STRANGER, `insert into owner values ('${STRANGER}')`), /permission denied/);
  for (const table of ['items', 'marks', 'shops']) {
    await assert.rejects(as('anon', '', `select * from ${table}`), /permission denied/);
  }
});
