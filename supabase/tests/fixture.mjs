// נתוני בדיקה: קטגוריות-אב וילדים, 22 חברות מפורסמות + כמה שאינן מפורסמות
export const FIXTURE = `
insert into public.categories (slug, name, sort_order) values
  ('kli-tahbura', 'כלי תחבורה', 1), ('eventim', 'אירועים', 2), ('shiputzim', 'כלים וציוד', 3);
insert into public.categories (parent_id, slug, name, sort_order)
  select id, 'masaiyot', 'משאיות', 1 from public.categories where slug='kli-tahbura' union all
  select id, 'rehev', 'רכב', 2 from public.categories where slug='kli-tahbura' union all
  select id, 'yachtot', 'יאכטות', 3 from public.categories where slug='kli-tahbura' union all
  select id, 'ohalim', 'אוהלים', 1 from public.categories where slug='eventim';

insert into public.businesses (slug, name, status, is_verified, city_id, created_at)
select 'biz-' || g, 'חברה ' || g, 'published', (g % 3 = 0),
       (select id from public.cities where slug = case when g % 2 = 0 then 'tel-aviv' else 'haifa' end),
       timestamptz '2026-11-01' + (g || ' hours')::interval
from generate_series(1, 22) g;

-- שלוש חברות שלא אמורות להופיע בציבור
insert into public.businesses (slug, name, status) values
  ('draft-1', 'טיוטה', 'draft'), ('pending-1', 'ממתינה', 'pending'), ('arch-1', 'בארכיון', 'archived');

-- שיוך: כל החברות לכלי תחבורה דרך הילדים; חלק בשני ילדים
insert into public.business_categories (business_id, category_id, is_primary)
select b.id, (select id from public.categories where slug = case when n % 2 = 0 then 'rehev' else 'masaiyot' end), true
from (select id, row_number() over (order by slug) n from public.businesses where status='published') b;
insert into public.business_categories (business_id, category_id, is_primary)
select b.id, (select id from public.categories where slug='yachtot'), false
from (select id, row_number() over (order by slug) n from public.businesses where status='published') b where n <= 6;
`;
