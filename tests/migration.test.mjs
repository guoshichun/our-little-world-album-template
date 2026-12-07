import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const migration = readFileSync(new URL("../supabase/migrations/20261207000100_private_memory.sql", import.meta.url), "utf8");

const stub = `
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key);
create or replace function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
end $$;
create schema if not exists storage;
create table if not exists storage.buckets (
  id text primary key,
  name text,
  public boolean
);
create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text,
  name text
);
create or replace function storage.foldername(name text) returns text[]
language sql immutable as $$ select string_to_array(name, '/') $$;
alter table storage.objects enable row level security;
alter table storage.buckets enable row level security;
`;

test("fresh database applies the template migration with RLS and no seed rows", async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec("create extension if not exists pgcrypto;");
  await db.exec(stub);
  await db.exec(migration);
  const tables = ["site_settings", "albums", "media", "memories", "memory_media", "letters", "diary_entries", "diary_media", "diary_tags", "anniversaries", "wishes", "trips", "trip_photos", "songs"];
  for (const table of tables) {
    const flags = await db.query(`select relrowsecurity, relforcerowsecurity from pg_class where relname = $1`, [table]);
    assert.equal(flags.rows[0].relrowsecurity, true, table);
    assert.equal(flags.rows[0].relforcerowsecurity, true, table);
    const count = await db.query(`select count(*)::int as n from public.${table}`);
    assert.equal(count.rows[0].n, 0, table);
  }
  const bucket = await db.query(`select public from storage.buckets where id = 'private-media'`);
  assert.equal(bucket.rows[0].public, false);
  const policies = await db.query(`select count(*)::int as n from pg_policies where schemaname = 'public'`);
  assert.equal(policies.rows[0].n, tables.length);
  await db.close();
});
