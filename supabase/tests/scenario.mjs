// End-to-end scenario at the DB level, mirroring what the admin actions do:
// create company without logo, unverified, in a NEW city, in two sub-categories,
// as draft → reopen → publish → check profile data, filters, counters, pagination.
import { makeDb } from "./db.mjs";
import { FIXTURE } from "./fixture.mjs";
import assert from "node:assert/strict";

const db = await makeDb({ extra: [FIXTURE] });
const q = async (sql, p = []) => (await db.query(sql, p)).rows;
const search = async (args) => {
  const keys = Object.keys(args);
  return (await db.query(`select public.search_businesses(${keys.map((k, i) => `${k} => $${i + 1}`).join(", ")}) r`, Object.values(args))).rows[0].r;
};
const allPages = async (args) => {
  const first = await search({ ...args, p_limit: 12, p_offset: 0 });
  const ids = [...first.ids];
  for (let off = 12; off < first.total; off += 12) ids.push(...(await search({ ...args, p_limit: 12, p_offset: off })).ids);
  return { total: first.total, ids };
};

// 1. new city (same normalization as findOrCreateCity)
const raw = "  מצפה   רמון ";
const clean = raw.trim().replace(/\s+/g, " ");
const existing = await q("select id from public.cities where public.normalize_city_name(name) = public.normalize_city_name($1)", [clean]);
assert.equal(existing.length, 0);
const [city] = await q("insert into public.cities (slug, name, sort_order) values ('mitzpe-ramon-qa', $1, 10000) returning id, name", [clean]);
assert.equal(city.name, "מצפה רמון");
// duplicate attempt with different spacing is blocked
await assert.rejects(q("insert into public.cities (slug, name) values ('dup', 'מצפה רמון ')"));

// 2. company: no logo, not verified, draft
const [biz] = await q(`insert into public.businesses (slug, name, status, is_verified, city_id, logo_url)
  values ('qa-company', 'חברת בדיקה QA', 'draft', false, $1, null) returning id`, [city.id]);
const cats = Object.fromEntries((await q("select slug, id from public.categories where slug in ('masaiyot','yachtot')")).map((r) => [r.slug, r.id]));
await q("select public.set_business_categories($1, $2::uuid[], $3)", [biz.id, `{${cats.masaiyot},${cats.yachtot}}`, cats.yachtot]);

// 3. reopen for editing: what the edit page loads
const [row] = await q(`select b.logo_url, b.is_verified, b.status, c.name city,
  (select array_agg(cat.slug order by cat.slug) from public.business_categories bc join public.categories cat on cat.id = bc.category_id where bc.business_id = b.id) cats,
  (select cat.slug from public.business_categories bc join public.categories cat on cat.id = bc.category_id where bc.business_id = b.id and bc.is_primary) primary_cat
  from public.businesses b join public.cities c on c.id = b.city_id where b.id = $1`, [biz.id]);
assert.deepEqual(row, { logo_url: null, is_verified: false, status: "draft", city: "מצפה רמון", cats: ["masaiyot", "yachtot"], primary_cat: "yachtot" });

// draft is not public
assert.equal((await allPages({})).ids.includes(biz.id), false);
assert.equal((await allPages({})).total, 22);

// 4. publish (verification stays off)
await q("update public.businesses set status = 'published' where id = $1", [biz.id]);
const all = await allPages({});
assert.equal(all.total, 23);
assert.equal(new Set(all.ids).size, 23);
assert.equal(all.ids.filter((x) => x === biz.id).length, 1, "counted once in the general list");
assert.deepEqual([all.ids.length], [23]);

// 5. category pages / filters / counters
const parent = await allPages({ p_category: "kli-tahbura" });
assert.equal(parent.ids.filter((x) => x === biz.id).length, 1, "once on parent page despite two children");
assert.ok((await search({ p_category: "masaiyot", p_limit: 100 })).ids.includes(biz.id));
assert.ok((await search({ p_category: "yachtot", p_limit: 100 })).ids.includes(biz.id));
assert.ok(!(await search({ p_category: "rehev", p_limit: 100 })).ids.includes(biz.id));
const byCity = await search({ p_city: "mitzpe-ramon-qa", p_limit: 100 });
assert.deepEqual(byCity.ids, [biz.id]);
assert.ok(!(await search({ p_verified_only: true, p_limit: 100 })).ids.includes(biz.id), "not in verified-only");
const f = (await q("select public.search_business_facets() f"))[0].f;
const cnt = (slug) => f.categories.find((c) => c.slug === slug)?.count;
assert.equal(cnt("kli-tahbura"), 23);
assert.equal(f.cities.find((c) => c.slug === "mitzpe-ramon-qa")?.count, 1);

// 6. pagination: 23 → 2 pages (12 + 11), page 3 empty → app redirects to page 2
const p3 = await search({ p_limit: 12, p_offset: 24 });
assert.equal(p3.total, 23);
assert.deepEqual(p3.ids, []);

// 7. deleting a company while on the last page: still consistent
await q("delete from public.businesses where slug = 'biz-22'");
const after = await allPages({});
assert.equal(after.total, 22);
assert.equal(new Set(after.ids).size, 22);

console.log("scenario: all checks passed");
