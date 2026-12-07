-- ============================================================================
-- 0023 — מדידת אתר מבוססת הסכמה (site_analytics_events)
--
-- טבלה אחת לכל אירועי המדידה של האתר הציבורי: כניסות ומקורות תנועה,
-- חיפושים וחיפושים ללא תוצאות, צפיות בספקים, קליקים לטלפון ולוואטסאפ,
-- לחיצות על מודעות והרשמות שהושלמו.
--
-- נכתבת רק אחרי שהגולש אישר עוגיות מדידה (הבדיקה בצד הלקוח וגם
-- בנתיב /api/analytics, שבודק את עוגיית ההסכמה לפני כתיבה).
--
-- פרטיות:
--   · אין IP, אין user agent מלא, אין מייל/טלפון/שם. visitor_id הוא
--     מזהה אקראי שנוצר רק אחרי הסכמה ומתאפס בניקוי הדפדפן.
--   · מונחי חיפוש נחתכים ל-80 תווים, ומספרים ארוכים (טלפון, ת"ז)
--     מוחלפים ב-# כבר בשרת לפני הכתיבה.
--   · referrer נשמר כשם מארח בלבד, בלי נתיב ופרמטרים.
--
-- מניעת כפילויות: dedupe_key ייחודי. הלקוח מחשב מפתח לכל אירוע שאסור
-- שייספר פעמיים (צפייה בספק = מבקר+ספק+יום, חיפוש = מבקר+שאילתה+סשן,
-- קליק = מבקר+יעד+חלון של 10 שניות), והכתיבה היא on conflict do nothing.
--
-- הכתיבה נעשית רק בנתיב השרת עם מפתח השירות; RLS חוסם כתיבה וקריאה
-- אנונימיות. הקריאה לצוות בלבד (is_staff) — לדשבורד /admin/analytics.
-- עצמאית בכוונה: לא תלויה בטבלאות של 0008.
-- ============================================================================

create table if not exists public.site_analytics_events (
  id              bigserial primary key,
  event           text not null check (event in (
                    'page_view', 'search', 'search_no_results', 'business_view',
                    'phone_click', 'whatsapp_click', 'ad_click', 'signup_complete'
                  )),
  visitor_id      text not null check (char_length(visitor_id) between 8 and 64),
  session_id      text check (char_length(session_id) <= 64),
  path            text check (char_length(path) <= 512),
  referrer_host   text check (char_length(referrer_host) <= 255),
  utm_source      text check (char_length(utm_source) <= 100),
  utm_medium      text check (char_length(utm_medium) <= 100),
  utm_campaign    text check (char_length(utm_campaign) <= 150),
  -- קישורים רכים (בלי foreign key): מחיקת עסק או באנר לא אמורה להיכשל
  -- בגלל היסטוריית מדידה, והטבלה לא תלויה בסדר המיגרציות.
  business_id     uuid,
  banner_id       uuid,
  search_query    text check (char_length(search_query) <= 80),
  search_category text check (char_length(search_category) <= 120),
  search_city     text check (char_length(search_city) <= 120),
  result_count    integer,
  device          text check (device in ('mobile', 'tablet', 'desktop')),
  dedupe_key      text not null check (char_length(dedupe_key) <= 200),
  created_at      timestamptz not null default now()
);

create unique index if not exists site_analytics_events_dedupe_idx
  on public.site_analytics_events (dedupe_key);
create index if not exists site_analytics_events_event_date_idx
  on public.site_analytics_events (event, created_at desc);
create index if not exists site_analytics_events_business_idx
  on public.site_analytics_events (business_id, event, created_at desc)
  where business_id is not null;
create index if not exists site_analytics_events_no_results_idx
  on public.site_analytics_events (created_at desc)
  where event = 'search_no_results';

alter table public.site_analytics_events enable row level security;

drop policy if exists "site_analytics_events staff read" on public.site_analytics_events;
create policy "site_analytics_events staff read"
  on public.site_analytics_events for select
  using (public.is_staff());

comment on table public.site_analytics_events is
  'מדידת אתר מבוססת הסכמה. נכתבת רק דרך /api/analytics עם מפתח השירות. ללא מידע אישי.';
