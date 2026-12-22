-- ============================================================================
-- 0024 — הקשחת פרטיות והרשאות (בעקבות הבדיקה המשפטית, LEGAL-AUDIT.md)
--
-- סטטוס: נכתבה ולא הורצה. לסביבת הפיתוח אין גישה לפרויקט ה-Supabase,
-- ולכן צריך להריץ אותה ידנית ב-SQL Editor. הקוד באתר תקין גם לפני וגם
-- אחרי ההרצה. אין כאן מחיקה של נתונים.
-- ============================================================================

begin;

-- 1. כתיבה אנונימית ישירה למסד.
--    המפתח הציבורי גלוי בדפדפן, ולכן "with check (true)" אפשר לכל אחד
--    לכתוב לטבלאות האלה בלי האימות, שדה הדבש והגבלת הקצב שבנתיבי ה-API.
--    ה-API כותב עם service_role ולא מושפע.
drop policy if exists leads_create on public.leads;
drop policy if exists newsletter_subscribe on public.newsletter_subscribers;
drop policy if exists review_reports_create on public.review_reports;
drop policy if exists search_queries_insert on public.search_queries;
drop policy if exists page_views_insert on public.page_views;

-- 2. המייל ומזהה הדפדפן של כותבי ביקורות.
--    RLS מסנן שורות ולא עמודות: מי שקורא ביקורת מאושרת ישירות מה-API של
--    Supabase היה מקבל גם את author_email ואת ip_hash. ההרשאה ניתנת לכל
--    העמודות חוץ משתיהן, לפי העמודות שקיימות בפועל.
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'reviews'
    and column_name not in ('author_email', 'ip_hash');

  revoke select on public.reviews from anon, authenticated;
  execute format('grant select (%s) on public.reviews to anon, authenticated', cols);
end $$;

-- 3. הסימונים שרק הצוות נותן.
--    0011 מאפשרת לבעל עסק להוסיף שורה ישירות דרך ה-API של Supabase. בלי
--    התנאים האלה הוא יכול לסמן את עצמו "פרטי הקשר נבדקו" או "ממומן".
drop policy if exists businesses_insert_own on public.businesses;
create policy businesses_insert_own on public.businesses
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and status in ('draft', 'pending')
    and not is_verified and not is_featured and not is_sponsored
    and tier = 'free'
  );

-- 4. אחסון: מגבלת גודל וסוג גם בבאקט, וסגירת העלאה ישירה מהדפדפן.
--    כל ההעלאות באתר עוברות בשרת, שבודק את תוכן הקובץ.
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
where id = 'business-images';

drop policy if exists "Authenticated users upload to their own folder" on storage.objects;

-- 5. פונקציית ניקוי לנתונים שאין בהם עוד צורך.
--    נוצרת בלבד ואינה מופעלת. תקופות השמירה הן הצעה שבעל האתר צריך לאשר,
--    ואז אפשר לתזמן: select cron.schedule('purge', '0 3 * * *',
--    'select public.purge_expired_personal_data()');
create or replace function public.purge_expired_personal_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.rate_limits where window_start < now() - interval '2 days';
  delete from public.site_analytics_events where created_at < now() - interval '14 months';
  update public.ad_events set visitor_hash = null
    where visitor_hash is not null and created_at < now() - interval '14 months';
end $$;
revoke all on function public.purge_expired_personal_data() from public, anon, authenticated;

commit;
