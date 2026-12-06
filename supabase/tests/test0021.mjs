import { makeDb } from "./db.mjs";
import { FIXTURE } from "./fixture.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";

const MIG21 = new URL("../migrations/0021_multi_category_hierarchy_search.sql", import.meta.url).pathname;
let pass = 0;
const ok = (name, fn) => fn().then(() => { pass++; console.log("✓", name); }, (e) => { console.log("✗", name, "\n   ", e.message); process.exitCode = 1; });

const db = await makeDb({ extra: [FIXTURE] });
const q1 = async (sql, p = []) => (await db.query(sql, p)).rows;
const search = async (args) => {
  const keys = Object.keys(args);
  const sql = `select public.search_businesses(${keys.map((k, i) => `${k} => $${i + 1}`).join(", ")}) r`;
  return (await db.query(sql, Object.values(args))).rows[0].r;
};
const pageAll = async (args, size = 12) => {
  const first = await search({ ...args, p_limit: size, p_offset: 0 });
  const pages = [first.ids];
  for (let off = size; off < first.total; off += size) pages.push((await search({ ...args, p_limit: size, p_offset: off })).ids);
  return { total: first.total, pages, all: pages.flat() };
};

await ok("22 published companies: 2 pages, all 22, no duplicates", async () => {
  const r = await pageAll({});
  assert.equal(r.total, 22);
  assert.equal(r.pages.length, 2);
  assert.deepEqual(r.pages.map((p) => p.length), [12, 10]);
  assert.equal(new Set(r.all).size, 22);
});

await ok("stable order with equal ratings, and after updates between pages", async () => {
  for (const sort of ["relevance", "rating", "reviews", "newest", "name"]) {
    const a = await pageAll({ p_sort: sort });
    await db.exec("update public.businesses set view_count = view_count + 1 where slug in ('biz-3','biz-17')");
    const b = await pageAll({ p_sort: sort });
    assert.deepEqual(a.all, b.all, sort);
    assert.equal(new Set(a.all).size, 22, sort);
  }
});

await ok("draft/pending/archived are not shown and not counted", async () => {
  const r = await search({ p_limit: 100 });
  const hidden = await q1("select id from public.businesses where status <> 'published'");
  for (const h of hidden) assert.ok(!r.ids.includes(h.id));
  assert.equal(r.total, 22);
});

await ok("published unverified company appears; verified-only filters", async () => {
  const all = await search({ p_limit: 100 });
  const unverified = await q1("select id from public.businesses where status='published' and not is_verified");
  assert.ok(unverified.length > 0);
  for (const u of unverified) assert.ok(all.ids.includes(u.id));
  const v = await search({ p_verified_only: true, p_limit: 100 });
  assert.equal(v.total, 7);
});

await ok("parent includes children; company in two children counted once", async () => {
  const parent = await pageAll({ p_category: "kli-tahbura" });
  assert.equal(parent.total, 22);
  assert.equal(new Set(parent.all).size, 22);
  assert.equal((await search({ p_category: "yachtot", p_limit: 100 })).total, 6);
  assert.equal((await search({ p_category: "rehev", p_limit: 100 })).total, 11);
  assert.equal((await search({ p_category: "ohalim", p_limit: 100 })).total, 0);
  assert.equal((await search({ p_category: "no-such", p_limit: 100 })).total, 0);
});

await ok("page past the end: total kept, ids empty (app redirects to last page)", async () => {
  const r = await search({ p_limit: 12, p_offset: 48 });
  assert.equal(r.total, 22);
  assert.deepEqual(r.ids, []);
});

await ok("city + category filter: count matches fetched rows", async () => {
  const r = await pageAll({ p_city: "tel-aviv", p_category: "kli-tahbura" }, 5);
  assert.equal(r.total, 11);
  assert.equal(r.all.length, 11);
  assert.equal(new Set(r.all).size, 11);
});

await ok("facets: parent rolls up children without duplicates; old 5-arg call still works", async () => {
  const f = (await q1("select public.search_business_facets() f"))[0].f;
  const cnt = (slug) => f.categories.find((c) => c.slug === slug)?.count;
  assert.equal(cnt("kli-tahbura"), 22);
  assert.equal(cnt("yachtot"), 6);
  assert.equal(cnt("rehev") + cnt("masaiyot"), 22);
  await q1("select public.search_business_facets(p_query => null, p_city => 'haifa', p_min_rating => null, p_verified_only => false, p_price_range => null)");
});

await ok("set_business_categories: several categories, one primary, no duplicates", async () => {
  const [b] = await q1("select id from public.businesses where slug='biz-1'");
  const rows = await q1("select id, slug from public.categories where slug in ('rehev','yachtot','ohalim')");
  const by = Object.fromEntries(rows.map((r) => [r.slug, r.id]));
  const links = () => q1("select c.slug, bc.is_primary from public.business_categories bc join public.categories c on c.id=bc.category_id where business_id=$1 order by c.slug", [b.id]);
  await q1("select public.set_business_categories($1, $2::uuid[], $3)", [b.id, `{${by.rehev},${by.ohalim},${by.ohalim}}`, by.ohalim]);
  assert.deepEqual(await links(), [{ slug: "ohalim", is_primary: true }, { slug: "rehev", is_primary: false }]);
  await q1("select public.set_business_categories($1, $2::uuid[], null)", [b.id, `{${by.yachtot}}`]);
  assert.deepEqual(await links(), [{ slug: "yachtot", is_primary: true }]);
  await assert.rejects(q1("select public.set_business_categories($1, $2::uuid[], null)", [b.id, `{${by.rehev},00000000-0000-0000-0000-000000000000}`]), /כבר לא קיימת/);
  assert.deepEqual(await links(), [{ slug: "yachtot", is_primary: true }]);
  await q1("select public.set_business_categories($1, $2::uuid[], $3)", [b.id, `{${by.rehev},${by.ohalim}}`, by.rehev]);
  const all = await pageAll({});
  assert.equal(all.total, 22);
  assert.equal(new Set(all.all).size, 22);
  assert.ok((await search({ p_category: "eventim", p_limit: 100 })).ids.includes(b.id));
});

await ok("hierarchy guard: no self, no descendant, no level 3, parent with children stays top-level", async () => {
  const id = async (s) => (await q1("select id from public.categories where slug=$1", [s]))[0].id;
  await assert.rejects(q1("update public.categories set parent_id = id where slug='eventim'"), /של עצמה|categories_no_self_parent/);
  await assert.rejects(q1("update public.categories set parent_id = $1 where slug='kli-tahbura'", [await id("rehev")]), /תתי-הקטגוריות שלה|ראשית/);
  await assert.rejects(q1("insert into public.categories (slug,name,parent_id) values ('x3','level3',$1)", [await id("rehev")]), /קטגוריה ראשית/);
  await assert.rejects(q1("update public.categories set parent_id = $1 where slug='eventim'", [await id("shiputzim")]), /חייבת להישאר קטגוריה ראשית/);
  await q1("update public.categories set parent_id = $1 where slug='shiputzim'", [await id("kli-tahbura")]);
  const [moved] = await q1("select slug from public.categories where slug='shiputzim'");
  assert.equal(moved.slug, "shiputzim");
  await q1("update public.categories set parent_id = null where slug='shiputzim'");
});

await ok("cities: normalized unique index blocks duplicates", async () => {
  await q1("insert into public.cities (slug, name) values ('new-city-1', 'קריית  הבדיקה ')");
  await assert.rejects(q1("insert into public.cities (slug, name) values ('new-city-2', 'קריית הבדיקה')"), /duplicate|unique/);
});

await ok("migration is idempotent (second run passes)", async () => {
  await db.exec(fs.readFileSync(MIG21, "utf8"));
});

await ok("repairs a missing primary on an existing company", async () => {
  const db2 = await makeDb({ upTo: 20, extra: [FIXTURE, "update public.business_categories set is_primary=false where business_id=(select id from public.businesses where slug='biz-2')"] });
  await db2.exec(fs.readFileSync(MIG21, "utf8"));
  const bad = (await db2.query("select count(*)::int c from (select business_id from public.business_categories group by business_id having count(*) filter (where is_primary) <> 1) x")).rows[0].c;
  assert.equal(bad, 0);
});

console.log(`\n${pass} passed`);
