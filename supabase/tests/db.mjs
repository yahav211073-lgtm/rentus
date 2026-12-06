import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { unaccent } from "@electric-sql/pglite/contrib/unaccent";
import { citext } from "@electric-sql/pglite/contrib/citext";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MIG = path.join(HERE, "..", "migrations");

const SHIM = `
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
do $$ begin create role service_role; exception when duplicate_object then null; end $$;
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now());
create or replace function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $f$;
create or replace function auth.jwt() returns jsonb language sql stable as $f$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $f$;
create or replace function auth.role() returns text language sql stable as $f$ select current_setting('role', true) $f$;
create schema if not exists storage;
create table if not exists storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table if not exists storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
alter table storage.objects enable row level security;
create or replace function storage.foldername(name text) returns text[] language sql immutable as $f$ select string_to_array(name, '/') $f$;
`;

export async function makeDb({ upTo = Infinity, extra = [] } = {}) {
  const db = new PGlite({ extensions: { pg_trgm, unaccent, citext } });
  await db.exec(SHIM);
  const files = fs.readdirSync(MIG).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    const n = parseInt(f, 10);
    if (n > upTo) continue;
    let sql = fs.readFileSync(path.join(MIG, f), "utf8");
    sql = sql.replace(/create extension if not exists "pgcrypto";/g, "");
    if (f.startsWith("0008")) sql = sql.replace(/\);[^\n]*\n0[^\n]*\n[^\n]*\n/, ");\n"); // תווים שהוקלדו בטעות בשורות 57–59
    if (f.startsWith("0010")) sql = sql.replace(/500\),\s*\n\s*\non conflict \(key\)/, "500)\non conflict (key)");
    try { await db.exec(sql); }
    catch (e) { throw new Error(`${f}: ${e.message}`); }
  }
  for (const s of extra) await db.exec(s);
  return db;
}
