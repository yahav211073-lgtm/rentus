begin;

-- חלק 1 מתוך 0018: טבלת אזורי השירות + הרשאות (שאר 0018 כבר קיים בייצור)
create table if not exists public.business_service_areas (
  business_id uuid not null references public.businesses(id) on delete cascade,
  area_id     uuid not null references public.areas(id)      on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (business_id, area_id)
);

create index if not exists business_service_areas_area_idx
  on public.business_service_areas(area_id);

comment on table public.business_service_areas is
  'האזורים שבהם העסק נותן שירות. נפרד מ-city_id, שהוא מקום המושב בלבד.';

alter table public.business_service_areas enable row level security;
alter table public.business_service_areas force row level security;

drop policy if exists business_service_areas_read on public.business_service_areas;
create policy business_service_areas_read on public.business_service_areas
  for select using (true);

drop policy if exists business_service_areas_manage on public.business_service_areas;
create policy business_service_areas_manage on public.business_service_areas
  for all to authenticated
  using (public.owns_business(business_id) or public.has_permission('businesses.manage'))
  with check (public.owns_business(business_id) or public.has_permission('businesses.manage'));

-- הרצה חוזרת של 0021: עכשיו כשהטבלה קיימת, פונקציות החיפוש נוצרות
-- מחדש עם תנאי אזורי השירות. בטוח להריץ שוב.
-- ============================================================================
-- 0021 — חברה בכמה קטגוריות, קטגוריות-אב ותתי-קטגוריות, חיפוש עם דפדוף יציב,
--        והוספת עיר מתוך טופס החברה
--
-- רקע: הסכימה תמכה מהיום הראשון בשיוך רבים-לרבים (business_categories)
-- ובהיררכיה (categories.parent_id). מה שחסר היה בשכבת האפליקציה ובשאילתות:
--
--   · הדפדוף ב-/search מיין רק לפי is_sponsored, rating_avg, review_count.
--     כשהרבה חברות בדירוג 0 (המצב הרגיל בחברות חדשות) Postgres לא
--     מתחייב לסדר זהה בין range(0,11) ל-range(12,23), ולכן עמוד 2 יכול
--     להחזיר חברות שכבר הופיעו בעמוד 1 ולהשמיט אחרות. כאן הספירה והשליפה
--     עוברות לפונקציה אחת, מאותו CTE, עם id כשובר שוויון אחרון.
--   · מסנני תגיות ואזור נקראו מה-URL ולא הופעלו מול המסד. עכשיו הם
--     חלק מאותה פונקציה, כך שהמונה והרשימה תמיד מסכימים.
--   · קטגוריית-אב כוללת את כל הצאצאים שלה, וחברה שמשויכת לשני ילדים
--     נספרת פעם אחת (EXISTS ולא JOIN).
--
-- הקובץ idempotent: אפשר להריץ אותו שוב בלי נזק.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. שלמות השיוכים הקיימים
--
-- השיוכים כבר יושבים בטבלת רבים-לרבים, כך שאין מה להעתיק מעמודה
-- בודדת. מה שכן צריך: לכל חברה עם שיוך אחד לפחות יש בדיוק קטגוריה
-- ראשית אחת (פירורי לחם, "חברות דומות"). חברה ותיקה שאיבדה את השורה
-- הראשית (למשל כשמנהל החליף קטגוריה בעבר) מקבלת את השיוך הוותיק
-- ביותר שנשאר לה כראשי.
-- ----------------------------------------------------------------------------

update public.business_categories bc
set is_primary = true
from (
  select distinct on (l.business_id) l.business_id, l.category_id
  from public.business_categories l
  where not exists (
    select 1 from public.business_categories p
    where p.business_id = l.business_id and p.is_primary
  )
  order by l.business_id, l.category_id
) fix
where bc.business_id = fix.business_id
  and bc.category_id = fix.category_id;


-- ----------------------------------------------------------------------------
-- 2. היררכיית קטגוריות
--
-- הממשק תומך בשתי רמות (אב ← ילד). הטריגר אוכף את זה במסד כדי שגם
-- קריאה ישירה ל-API לא תיצור מעגל או רמה שלישית שהאתר לא יודע להציג:
--   · קטגוריה לא יכולה להיות האב של עצמה (כבר נאכף ב-check מ-0002)
--   · קטגוריה לא יכולה להיות משויכת לאחד הצאצאים שלה
--   · האב חייב להיות קטגוריה ראשית
--   · קטגוריה שיש לה תתי-קטגוריות לא יכולה להפוך לתת-קטגוריה בעצמה
--
-- ה-slug לא משתנה כשמזיזים קטגוריה בהיררכיה, ולכן /category/<slug>
-- ממשיך לעבוד אחרי ההעברה.
-- ----------------------------------------------------------------------------

create or replace function public.categories_guard_hierarchy()
returns trigger
language plpgsql
as $$
begin
  if new.parent_id is null then
    return new;
  end if;

  if new.parent_id = new.id then
    raise exception 'קטגוריה לא יכולה להיות קטגוריית האב של עצמה.'
      using errcode = '23514';
  end if;

  -- הולכים במעלה העץ מהאב החדש. אם מגיעים לקטגוריה עצמה — זה מעגל.
  if exists (
    with recursive ancestors as (
      select c.id, c.parent_id, 1 as depth
      from public.categories c
      where c.id = new.parent_id
      union all
      select c.id, c.parent_id, a.depth + 1
      from public.categories c
      join ancestors a on c.id = a.parent_id
      where a.depth < 50
    )
    select 1 from ancestors where id = new.id
  ) then
    raise exception 'אי אפשר לשייך קטגוריה לאחת מתתי-הקטגוריות שלה.'
      using errcode = '23514';
  end if;

  if exists (
    select 1 from public.categories
    where id = new.parent_id and parent_id is not null
  ) then
    raise exception 'אפשר לבחור כקטגוריית אב רק קטגוריה ראשית (האתר מציג שתי רמות).'
      using errcode = '23514';
  end if;

  if tg_op = 'UPDATE' and exists (
    select 1 from public.categories where parent_id = new.id
  ) then
    raise exception 'לקטגוריה הזו יש תתי-קטגוריות, ולכן היא חייבת להישאר קטגוריה ראשית.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists categories_guard_hierarchy on public.categories;
create trigger categories_guard_hierarchy
  before insert or update of parent_id on public.categories
  for each row execute function public.categories_guard_hierarchy();


-- ----------------------------------------------------------------------------
-- 3. שמירת קטגוריות של חברה — פעולה אטומית אחת
--
-- מחיקה והכנסה מחדש מהאפליקציה בשתי קריאות השאירו חלון שבו לחברה
-- אין קטגוריה בכלל (ואם הקריאה השנייה נכשלה, היא נשארה כך). כאן הכל
-- בטרנזקציה אחת: כפילויות מסוננות, מזהים לא קיימים נדחים, ובדיוק
-- שיוך אחד מסומן כראשי.
--
-- service_role בלבד: הפעולה נקראת מפעולות הניהול אחרי requireStaff().
-- ----------------------------------------------------------------------------

create or replace function public.set_business_categories(
  p_business_id uuid,
  p_category_ids uuid[],
  p_primary_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ids uuid[];
  v_primary uuid;
begin
  select coalesce(array_agg(distinct c.id), '{}')
  into v_ids
  from public.categories c
  where c.id = any(coalesce(p_category_ids, '{}'));

  if cardinality(coalesce(p_category_ids, '{}')) > 0
     and cardinality(v_ids) <> (select count(distinct x) from unnest(p_category_ids) x) then
    raise exception 'אחת הקטגוריות שנבחרו כבר לא קיימת. רעננו את העמוד ובחרו שוב.'
      using errcode = '23503';
  end if;

  v_primary := case
    when p_primary_id = any(v_ids) then p_primary_id
    else (select c.id from public.categories c
          where c.id = any(v_ids)
          order by c.parent_id nulls last, c.sort_order, c.name
          limit 1)
  end;

  delete from public.business_categories
  where business_id = p_business_id
    and not (category_id = any(v_ids));

  -- קודם מורידים את הסימון הראשי הישן, אחרת האינדקס הייחודי
  -- business_categories_one_primary נכשל באמצע ההחלפה.
  update public.business_categories
  set is_primary = false
  where business_id = p_business_id and is_primary
    and category_id is distinct from v_primary;

  insert into public.business_categories (business_id, category_id, is_primary)
  select p_business_id, x, x = v_primary
  from unnest(v_ids) x
  on conflict (business_id, category_id)
  do update set is_primary = excluded.is_primary;
end;
$$;

revoke all on function public.set_business_categories(uuid, uuid[], uuid) from public, anon, authenticated;
grant execute on function public.set_business_categories(uuid, uuid[], uuid) to service_role;


-- ----------------------------------------------------------------------------
-- 4. ערים — מניעת כפילויות כשמוסיפים עיר מתוך טופס החברה
--
-- נרמול: רווחים בקצוות נחתכים ורצף רווחים הופך לרווח אחד. "תל  אביב "
-- ו"תל אביב" הם אותה עיר. האינדקס הייחודי נוצר רק אם אין כבר כפילויות
-- במסד — אחרת היצירה הייתה נכשלת ומפילה את כל המיגרציה. האפליקציה
-- בודקת כפילות לפני ההכנסה בכל מקרה; האינדקס סוגר מרוץ בין שני מנהלים.
-- ----------------------------------------------------------------------------

create or replace function public.normalize_city_name(p_name text)
returns text
language sql
immutable
as $$ select lower(regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g')) $$;

do $$
begin
  if not exists (
    select 1 from public.cities
    group by public.normalize_city_name(name)
    having count(*) > 1
  ) then
    create unique index if not exists cities_name_normalized_key
      on public.cities (public.normalize_city_name(name));
  else
    raise notice 'cities: נמצאו שמות כפולים — האינדקס הייחודי לא נוצר. יש לאחד אותם ולהריץ שוב.';
  end if;
end $$;


-- ----------------------------------------------------------------------------
-- 5. חיפוש עם ספירה ושליפה מאותו מקור
--
-- מחזיר { total, ids } — סך התוצאות ומזהי העמוד המבוקש לפי הסדר.
-- הספירה והעמוד נגזרים מאותו CTE, ולכן אי אפשר שהמונה יגיד 22 והדפדוף
-- יראה 12. סדר המיון זהה לזה שהיה באפליקציה, עם id בסוף כדי שהוא
-- יהיה דטרמיניסטי.
--
-- security invoker: רץ בהרשאות המבקש, כך ש-RLS של businesses נאכף
-- כרגיל, ובנוסף מסונן status = 'published' במפורש. is_verified הוא
-- תג תצוגה בלבד ואינו תנאי להופעה (אלא אם הגולש סינן "מאומתות בלבד").
-- ----------------------------------------------------------------------------

-- business_service_areas נוצרת ב-0018. במסד שבו 0018 לא הורצה, הפונקציה
-- נוצרת בלי תנאי אזורי השירות (אחרת יצירתה נכשלת על טבלה חסרה).
-- הרצה חוזרת של 0021 אחרי 0018 תוסיף את התנאי.
do $wrap_search$
declare
  v_sql text := $body$create or replace function public.search_businesses(
  p_query         text    default null,
  p_category      text    default null,
  p_city          text    default null,
  p_area          text    default null,
  p_tags          text[]  default null,
  p_min_rating    numeric default null,
  p_verified_only boolean default false,
  p_price_range   int[]   default null,
  p_sort          text    default 'relevance',
  p_limit         int     default 12,
  p_offset        int     default 0
)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with recursive
  q as (
    select nullif(btrim(coalesce(p_query, '')), '') as text
  ),
  tsq as (
    select case when q.text is null then null
                else websearch_to_tsquery('simple', unaccent(q.text)) end as query
    from q
  ),
  cat_tree as (
    select c.id from public.categories c where c.slug = p_category
    union
    select ch.id from public.categories ch join cat_tree t on ch.parent_id = t.id
  ),
  area as (
    select a.id from public.areas a where a.slug = p_area
  ),
  matched as (
    select
      b.id, b.is_sponsored, b.rating_avg, b.review_count, b.created_at, b.name,
      case when (select query from tsq) is null then 0
           else ts_rank(b.search_vector, (select query from tsq)) end as rank
    from public.businesses b
    where b.status = 'published'
      and ((select query from tsq) is null or b.search_vector @@ (select query from tsq))
      and (p_city is null or b.city_id = (select ci.id from public.cities ci where ci.slug = p_city))
      and (p_category is null or exists (
            select 1 from public.business_categories bc
            where bc.business_id = b.id and bc.category_id in (select id from cat_tree)))
      and (p_area is null or (
            b.area_id = (select id from area)
            or exists (select 1 from public.cities ci
                       where ci.id = b.city_id and ci.area_id = (select id from area))
            or exists (select 1 from public.business_service_areas sa
                       where sa.business_id = b.id and sa.area_id = (select id from area))))
      and (p_tags is null or cardinality(p_tags) = 0 or (
            select count(distinct t.slug)
            from public.business_tags bt
            join public.tags t on t.id = bt.tag_id
            where bt.business_id = b.id and t.slug = any(p_tags)
          ) = (select count(distinct x) from unnest(p_tags) x))
      and (p_min_rating is null or b.rating_avg >= p_min_rating)
      and (not coalesce(p_verified_only, false) or b.is_verified)
      and (p_price_range is null or cardinality(p_price_range) = 0 or b.price_range = any(p_price_range))
  ),
  ordered as (
    select m.id,
      row_number() over (
        order by
          m.is_sponsored desc,
          case when p_sort = 'relevance' and (select text from q) is not null then m.rank end desc nulls last,
          case when p_sort in ('relevance', 'rating') then m.rating_avg end desc nulls last,
          case when p_sort in ('relevance', 'rating', 'reviews') then m.review_count end desc nulls last,
          case when p_sort = 'newest' then m.created_at end desc nulls last,
          case when p_sort in ('name', 'distance') then m.name end asc nulls last,
          m.id
      ) as pos
    from matched m
  )
  select jsonb_build_object(
    'total', (select count(*) from ordered),
    'ids', coalesce((
      select jsonb_agg(o.id order by o.pos)
      from ordered o
      where o.pos > greatest(coalesce(p_offset, 0), 0)
        and o.pos <= greatest(coalesce(p_offset, 0), 0) + greatest(coalesce(p_limit, 12), 1)
    ), '[]'::jsonb)
  );
$$;$body$;
begin
  if to_regclass('public.business_service_areas') is null then
    v_sql := replace(v_sql, $c$
            or exists (select 1 from public.business_service_areas sa
                       where sa.business_id = b.id and sa.area_id = (select id from area))$c$, '');
  end if;
  execute v_sql;
end
$wrap_search$;

grant execute on function public.search_businesses(text, text, text, text, text[], numeric, boolean, int[], text, int, int)
  to anon, authenticated;


-- ----------------------------------------------------------------------------
-- 6. facets — אותם כללים כמו החיפוש
--
-- שני שינויים מול 0012:
--   · מוני קטגוריה מגלגלים ילדים לאב, וחברה נספרת פעם אחת גם אם היא
--     משויכת לשני ילדים של אותו אב.
--   · אזור ותגיות מסננים גם את המונים, כמו את הרשימה.
--
-- החתימה הישנה נמחקת כדי שלא יהיו שתי גרסאות עם ברירות מחדל חופפות
-- (PostgREST מחזיר שגיאת עמימות במצב כזה). קריאה בפורמט הישן (5 פרמטרים
-- בשם) עדיין עובדת מול החתימה החדשה, כך שהקוד הקיים לא נשבר בזמן הפריסה.
-- ----------------------------------------------------------------------------

drop function if exists public.search_business_facets(text, text, numeric, boolean, int[]);

-- business_service_areas נוצרת ב-0018. במסד שבו 0018 לא הורצה, הפונקציה
-- נוצרת בלי תנאי אזורי השירות (אחרת יצירתה נכשלת על טבלה חסרה).
-- הרצה חוזרת של 0021 אחרי 0018 תוסיף את התנאי.
do $wrap_facets$
declare
  v_sql text := $body$create or replace function public.search_business_facets(
  p_query         text    default null,
  p_city          text    default null,
  p_min_rating    numeric default null,
  p_verified_only boolean default false,
  p_price_range   int[]   default null,
  p_area          text    default null,
  p_tags          text[]  default null
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with
  tsq as (
    select case when nullif(btrim(coalesce(p_query, '')), '') is null then null
                else websearch_to_tsquery('simple', unaccent(p_query)) end as query
  ),
  area as (
    select a.id from public.areas a where a.slug = p_area
  ),
  base as (
    select b.id, b.city_id
    from public.businesses b
    where b.status = 'published'
      and ((select query from tsq) is null or b.search_vector @@ (select query from tsq))
      and (p_city is null or b.city_id = (select id from public.cities where slug = p_city))
      and (p_area is null or (
            b.area_id = (select id from area)
            or exists (select 1 from public.cities ci
                       where ci.id = b.city_id and ci.area_id = (select id from area))
            or exists (select 1 from public.business_service_areas sa
                       where sa.business_id = b.id and sa.area_id = (select id from area))))
      and (p_tags is null or cardinality(p_tags) = 0 or (
            select count(distinct t.slug)
            from public.business_tags bt join public.tags t on t.id = bt.tag_id
            where bt.business_id = b.id and t.slug = any(p_tags)
          ) = (select count(distinct x) from unnest(p_tags) x))
      and (p_min_rating is null or b.rating_avg >= p_min_rating)
      and (not coalesce(p_verified_only, false) or b.is_verified)
      and (p_price_range is null or cardinality(p_price_range) = 0 or b.price_range = any(p_price_range))
  )
  select jsonb_build_object(
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object('slug', c.slug, 'name', c.name, 'count', x.cnt) order by x.cnt desc, c.name)
      from (
        -- כל שיוך נזקף לקטגוריה עצמה ולאב שלה; count(distinct) מבטיח
        -- שחברה בשני ילדים של אותו אב נספרת באב פעם אחת.
        select target.id as category_id, count(distinct base.id) as cnt
        from base
        join public.business_categories bc on bc.business_id = base.id
        join public.categories lc on lc.id = bc.category_id
        join public.categories target on target.id in (lc.id, lc.parent_id)
        group by target.id
      ) x
      join public.categories c on c.id = x.category_id
    ), '[]'::jsonb),
    'cities', coalesce((
      select jsonb_agg(jsonb_build_object('slug', ci.slug, 'name', ci.name, 'count', y.cnt) order by y.cnt desc, ci.name)
      from (
        select city_id, count(*) as cnt from base where city_id is not null group by city_id
      ) y
      join public.cities ci on ci.id = y.city_id
    ), '[]'::jsonb),
    'tags', coalesce((
      select jsonb_agg(jsonb_build_object('slug', t.slug, 'name', t.name, 'count', z.cnt) order by z.cnt desc, t.name)
      from (
        select bt.tag_id, count(distinct base.id) as cnt
        from base join public.business_tags bt on bt.business_id = base.id
        group by bt.tag_id
      ) z
      join public.tags t on t.id = z.tag_id
    ), '[]'::jsonb)
  );
$$;$body$;
begin
  if to_regclass('public.business_service_areas') is null then
    v_sql := replace(v_sql, $c$
            or exists (select 1 from public.business_service_areas sa
                       where sa.business_id = b.id and sa.area_id = (select id from area))$c$, '');
  end if;
  execute v_sql;
end
$wrap_facets$;

grant execute on function public.search_business_facets(text, text, numeric, boolean, int[], text, text[])
  to anon, authenticated;


commit;
