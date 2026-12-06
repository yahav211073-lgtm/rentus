// מסד שבו business_service_areas חסרה (כמו הייצור לפני 0022):
// 0021 חייבת לעבור, ואחריה 0022 חייבת ליצור את הטבלה ולעדכן את החיפוש.
import { makeDb } from "./db.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";

const read = (f) => fs.readFileSync(new URL(`../migrations/${f}`, import.meta.url), "utf8");
const usesServiceAreas = async (db) =>
  (await db.query("select pg_get_functiondef('public.search_businesses'::regproc) d")).rows[0].d.includes("business_service_areas");

const db = await makeDb({ upTo: 20 });
await db.exec("drop table public.business_service_areas cascade");

await db.exec(`begin;\n${read("0021_multi_category_hierarchy_search.sql")}\ncommit;`);
const r = (await db.query("select public.search_businesses(p_area => 'center', p_tags => array['open-shabbat']) r")).rows[0].r;
assert.equal(r.total, 0);
assert.equal(await usesServiceAreas(db), false, "בלי הטבלה הפונקציה נוצרת בלי תנאי אזורי שירות");

const f = (await db.query("select public.search_business_facets(p_area => 'center') f")).rows[0].f;
assert.ok(Array.isArray(f.categories));

await db.exec(read("0022_service_areas_catchup.sql"));
assert.ok((await db.query("select to_regclass('public.business_service_areas') t")).rows[0].t, "הטבלה נוצרה");
assert.equal(await usesServiceAreas(db), true, "אחרי 0022 החיפוש כולל אזורי שירות");
const pol = (await db.query("select policyname from pg_policies where tablename='business_service_areas' order by 1")).rows.map((x) => x.policyname);
assert.deepEqual(pol, ["business_service_areas_manage", "business_service_areas_read"]);

await db.exec(read("0022_service_areas_catchup.sql")); // הרצה חוזרת בטוחה
console.log("no-service-areas: 0021 then 0022, and a rerun, all OK");
