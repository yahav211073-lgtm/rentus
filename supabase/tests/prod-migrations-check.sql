-- בדיקה בלבד: לא משנה כלום במסד.
-- לכל מיגרציה נבדק אובייקט שרק היא יוצרת. present = false → כנראה לא הורצה.
select migration, present, checks from (values
  ('0001_foundation',             to_regclass('public.profiles') is not null and to_regprocedure('public.is_staff()') is not null, 'profiles + is_staff()'),
  ('0002_taxonomy',               to_regclass('public.areas') is not null and to_regclass('public.cities') is not null, 'areas + cities'),
  ('0003_businesses',             to_regclass('public.business_categories') is not null, 'business_categories'),
  ('0004_engagement',             to_regclass('public.favorites') is not null and to_regclass('public.leads') is not null, 'favorites + leads'),
  ('0005_content',                to_regclass('public.articles') is not null and to_regclass('public.testimonials') is not null, 'articles + testimonials'),
  ('0006_advertising',            to_regclass('public.ad_placements') is not null, 'ad_placements'),
  ('0007_billing',                to_regclass('public.subscriptions') is not null, 'subscriptions'),
  ('0008_analytics',              to_regclass('public.audit_logs') is not null, 'audit_logs'),
  ('0009_rls',                    exists(select 1 from pg_policies where schemaname='public' and policyname='businesses_public_read'), 'policy businesses_public_read'),
  ('0010_seed',                   (to_regclass('public.areas') is not null and (xpath('/row/v/text()', query_to_xml('select (exists(select 1 from public.areas)) as v', false, true, '')))[1]::text = 'true') , 'areas has rows'),
  ('0011_self_registration',      exists(select 1 from pg_policies where schemaname='public' and policyname='businesses_insert_staff'), 'policy businesses_insert_staff'),
  ('0012_search_facets',          exists(select 1 from pg_proc where proname='search_business_facets'), 'search_business_facets()'),
  ('0013_rental_categories',      (to_regclass('public.categories') is not null and (xpath('/row/v/text()', query_to_xml('select (exists(select 1 from public.categories where slug in (''klei-avoda'',''ziud-bniya''))) as v', false, true, '')))[1]::text = 'true'), 'seed slugs klei-avoda/ziud-bniya (לא מחייב אם הקטגוריות נוצרו בניהול)'),
  ('0014_images_storage',         (to_regclass('storage.buckets') is not null and (xpath('/row/v/text()', query_to_xml('select (exists(select 1 from storage.buckets where id=''business-images'')) as v', false, true, '')))[1]::text = 'true'), 'bucket business-images'),
  ('0015_reviews_moderation',     exists(select 1 from information_schema.columns where table_schema='public' and table_name='testimonials' and column_name='status') and to_regprocedure('public.is_web_url(text)') is not null, 'testimonials.status + is_web_url()'),
  ('0016_privilege_fix',          exists(select 1 from pg_trigger where tgname='profiles_guard_privileges'), 'trigger profiles_guard_privileges'),
  ('0017_home_sidebar_ad',        (to_regclass('public.ad_placements') is not null and (xpath('/row/v/text()', query_to_xml('select (exists(select 1 from public.ad_placements where key=''home_sidebar'')) as v', false, true, '')))[1]::text = 'true'), 'ad_placement home_sidebar'),
  ('0018_full_city_list',         (to_regclass('public.cities') is not null and (xpath('/row/v/text()', query_to_xml('select ((select count(*) from public.cities) >= 80) as v', false, true, '')))[1]::text = 'true'), 'cities count >= 80'),
  ('0018_service_areas',          to_regclass('public.business_service_areas') is not null, 'business_service_areas'),
  ('0018/0019_site_leads',        exists(select 1 from information_schema.columns where table_schema='public' and table_name='leads' and column_name='kind'), 'leads.kind'),
  ('0018_ad_slots',               (to_regclass('public.ad_placements') is not null and (xpath('/row/v/text()', query_to_xml('select (exists(select 1 from public.ad_placements where key in (''home_cta'',''categories_top''))) as v', false, true, '')))[1]::text = 'true'), 'ad_placements home_cta/categories_top'),
  ('0020_global_faq',             (to_regclass('public.faq') is not null and (xpath('/row/v/text()', query_to_xml('select (exists(select 1 from public.faq where scope=''global'')) as v', false, true, '')))[1]::text = 'true'), 'faq scope=global'),
  ('0021_multi_category',         exists(select 1 from pg_proc where proname='search_businesses') and exists(select 1 from pg_trigger where tgname='categories_guard_hierarchy'), 'search_businesses() + hierarchy trigger')
) as t(migration, present, checks)
order by migration;
