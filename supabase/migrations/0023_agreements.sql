-- =============================================================================
-- 0023 — הסכמי עבודה וחתימה דיגיטלית
-- =============================================================================
--
-- מודל:
--   agreements          — גרסה אחת של הסכם. שינוי אחרי חתימה ⇒ שורה חדשה
--                         עם אותו group_id ו-version+1, והישנה מסומנת superseded.
--   agreement_signers   — חותם אחד בגרסה (client / provider / guardian).
--                         קישור ההזמנה נשמר כ-hash בלבד (token_hash), לעולם לא
--                         כטקסט גלוי.
--   agreement_events    — יומן אירועים בלתי-משתנה: נוצר, נצפה, נחתם, הושלם,
--                         הופק PDF, הוחלף בגרסה. כל אירוע נושא agreement_id,
--                         version ו-content_hash.
--
-- הרשאות: RLS מופעל בלי אף מדיניות ⇒ anon/authenticated לא רואים כלום.
-- כל הגישה עוברת בשרת דרך מפתח השירות, אחרי בדיקת הרשאה בקוד
-- (טוקן הזמנה תקף לחותם, או role = 'admin' לספק השירות).
--
-- אחסון: באקט פרטי "agreements" לחתימות (PNG) ולעותק הסופי (PDF).
-- הקבצים מוגשים רק דרך נתיבי שרת שבודקים הרשאה — אין URL ציבורי.
--
-- הקובץ idempotent וניתן להרצה חוזרת.
-- =============================================================================

create table if not exists public.agreements (
  id                  uuid primary key default gen_random_uuid(),
  group_id            uuid not null default gen_random_uuid(),
  version             integer not null default 1 check (version >= 1),
  status              text not null default 'pending'
                      check (status in ('pending', 'completed', 'superseded', 'cancelled')),
  title               text not null,
  content             jsonb not null,
  content_hash        text not null,
  requires_guardian   boolean not null default false,
  created_by          uuid references auth.users(id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  completed_at        timestamptz,
  superseded_by       uuid references public.agreements(id) on delete set null,
  -- העותק הסופי
  pdf_status          text not null default 'none'
                      check (pdf_status in ('none', 'generating', 'ready', 'failed')),
  pdf_path            text,
  pdf_sha256          text,
  pdf_error           text,
  pdf_generated_at    timestamptz,
  pdf_claimed_at      timestamptz,
  unique (group_id, version)
);

create index if not exists agreements_group_idx on public.agreements(group_id, version desc);
create index if not exists agreements_status_idx on public.agreements(status, created_at desc);

create table if not exists public.agreement_signers (
  id                  uuid primary key default gen_random_uuid(),
  agreement_id        uuid not null references public.agreements(id) on delete cascade,
  role                text not null check (role in ('client', 'provider', 'guardian')),
  -- הכתובת שאליה נשלחה ההזמנה. נפרדת במכוון מ-contact_email שהחותם ממלא.
  invite_email        text,
  token_hash          text unique,
  token_expires_at    timestamptz,
  -- מה שהחותם מילא
  full_name           text,
  company             text,
  contact_email       text,
  -- החתימה
  signature_path      text,
  signed_at           timestamptz,
  signed_content_hash text,
  signed_version      integer,
  signed_by_user      uuid references auth.users(id) on delete set null,
  signer_ip           text,
  signer_user_agent   text,
  first_viewed_at     timestamptz,
  created_at          timestamptz not null default now(),
  unique (agreement_id, role)
);

create index if not exists agreement_signers_agreement_idx on public.agreement_signers(agreement_id);

create table if not exists public.agreement_events (
  id                  bigint generated always as identity primary key,
  agreement_id        uuid not null references public.agreements(id) on delete cascade,
  group_id            uuid not null,
  version             integer not null,
  content_hash        text not null,
  signer_id           uuid references public.agreement_signers(id) on delete set null,
  signer_role         text,
  type                text not null,
  actor               text,
  meta                jsonb not null default '{}'::jsonb,
  created_at          timestamptz not null default now()
);

create index if not exists agreement_events_agreement_idx on public.agreement_events(agreement_id, created_at);

-- יומן האירועים הוא append-only גם למפתח השירות: אין עדכון ואין מחיקה
-- של שורה בודדת (מחיקה מדורגת של הסכם שלם עדיין עובדת).
create or replace function public.agreement_events_immutable()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    raise exception 'agreement_events is append-only';
  end if;
  return null;
end $$;

drop trigger if exists agreement_events_no_update on public.agreement_events;
create trigger agreement_events_no_update
  before update on public.agreement_events
  for each row execute function public.agreement_events_immutable();

alter table public.agreements        enable row level security;
alter table public.agreement_signers enable row level security;
alter table public.agreement_events  enable row level security;

revoke all on public.agreements        from anon, authenticated;
revoke all on public.agreement_signers from anon, authenticated;
revoke all on public.agreement_events  from anon, authenticated;

-- -----------------------------------------------------------------------------
-- רישום חתימה — אטומי.
--
-- נועל את שורת ההסכם (FOR UPDATE), כך שחתימה ויצירת גרסה חדשה לא יכולות
-- לעבור זו את זו: אם ההסכם הוחלף, או שהנוסח שהחותם ראה (p_expected_hash)
-- אינו הנוסח הנוכחי, החתימה נדחית. עדכון החותם מותנה ב-signed_at is null,
-- ולכן לחיצה כפולה או רענון לא יוצרים חתימה שנייה. כשכל החתימות הנדרשות
-- התקבלו ההסכם עובר ל-completed באותה טרנזקציה.
-- -----------------------------------------------------------------------------
create or replace function public.agreement_record_signature(
  p_signer_id      uuid,
  p_expected_hash  text,
  p_full_name      text,
  p_company        text,
  p_contact_email  text,
  p_signature_path text,
  p_ip             text,
  p_user_agent     text,
  p_user_id        uuid,
  p_actor          text
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_signer    public.agreement_signers%rowtype;
  v_agreement public.agreements%rowtype;
  v_missing   integer;
  v_completed boolean := false;
begin
  select * into v_signer from public.agreement_signers where id = p_signer_id;
  if not found then
    return jsonb_build_object('result', 'not_found');
  end if;

  select * into v_agreement from public.agreements where id = v_signer.agreement_id for update;

  -- נקרא שוב אחרי הנעילה: ייתכן שבקשה מקבילה כבר חתמה.
  select * into v_signer from public.agreement_signers where id = p_signer_id;

  if v_signer.signed_at is not null then
    return jsonb_build_object('result', 'already_signed', 'status', v_agreement.status);
  end if;
  if v_agreement.status <> 'pending' then
    return jsonb_build_object('result', 'not_pending', 'status', v_agreement.status);
  end if;
  if v_agreement.content_hash <> p_expected_hash then
    return jsonb_build_object('result', 'stale', 'status', v_agreement.status);
  end if;
  if v_signer.role = 'guardian' and not v_agreement.requires_guardian then
    return jsonb_build_object('result', 'not_required', 'status', v_agreement.status);
  end if;

  update public.agreement_signers set
    full_name           = p_full_name,
    company             = p_company,
    contact_email       = p_contact_email,
    signature_path      = p_signature_path,
    signed_at           = now(),
    signed_content_hash = v_agreement.content_hash,
    signed_version      = v_agreement.version,
    signed_by_user      = p_user_id,
    signer_ip           = p_ip,
    signer_user_agent   = p_user_agent
  where id = p_signer_id and signed_at is null;

  insert into public.agreement_events
    (agreement_id, group_id, version, content_hash, signer_id, signer_role, type, actor, meta)
  values
    (v_agreement.id, v_agreement.group_id, v_agreement.version, v_agreement.content_hash,
     p_signer_id, v_signer.role, 'signed', p_actor,
     jsonb_build_object('full_name', p_full_name, 'company', p_company,
                        'contact_email', p_contact_email, 'invite_email', v_signer.invite_email,
                        'ip', p_ip));

  select count(*) into v_missing
  from public.agreement_signers s
  where s.agreement_id = v_agreement.id
    and s.signed_at is null
    and (s.role in ('client', 'provider') or (s.role = 'guardian' and v_agreement.requires_guardian));

  if v_missing = 0 then
    update public.agreements
      set status = 'completed', completed_at = now(), updated_at = now()
      where id = v_agreement.id;
    insert into public.agreement_events
      (agreement_id, group_id, version, content_hash, type, actor)
    values
      (v_agreement.id, v_agreement.group_id, v_agreement.version, v_agreement.content_hash,
       'completed', 'system');
    v_completed := true;
  end if;

  return jsonb_build_object('result', 'signed', 'completed', v_completed,
                            'status', case when v_completed then 'completed' else 'pending' end);
end $$;

-- -----------------------------------------------------------------------------
-- עדכון נוסח במקום — מותר רק כשאף אחד עוד לא חתם על הגרסה.
-- אחרת מוחזר 'has_signatures' והקוד יוצר גרסה חדשה (ומחליף את הישנה).
-- -----------------------------------------------------------------------------
create or replace function public.agreement_update_unsigned(
  p_agreement_id      uuid,
  p_title             text,
  p_content           jsonb,
  p_content_hash      text,
  p_requires_guardian boolean
) returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_agreement public.agreements%rowtype;
  v_signed    integer;
begin
  select * into v_agreement from public.agreements where id = p_agreement_id for update;
  if not found then return 'not_found'; end if;
  if v_agreement.status <> 'pending' then return 'not_pending'; end if;

  select count(*) into v_signed from public.agreement_signers
    where agreement_id = p_agreement_id and signed_at is not null;
  if v_signed > 0 then return 'has_signatures'; end if;

  update public.agreements set
    title = p_title, content = p_content, content_hash = p_content_hash,
    requires_guardian = p_requires_guardian, updated_at = now()
  where id = p_agreement_id;
  return 'updated';
end $$;

-- -----------------------------------------------------------------------------
-- החלפת גרסה — נועל את הגרסה הישנה ומסמן אותה superseded רק אם היא עדיין
-- pending/completed. מחזיר false אם מישהו אחר כבר החליף אותה.
-- -----------------------------------------------------------------------------
create or replace function public.agreement_supersede(
  p_old_id uuid,
  p_new_id uuid
) returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_rows integer;
begin
  perform 1 from public.agreements where id = p_old_id for update;
  update public.agreements
    set status = 'superseded', superseded_by = p_new_id, updated_at = now()
    where id = p_old_id and status in ('pending', 'completed');
  get diagnostics v_rows = row_count;
  return v_rows = 1;
end $$;

revoke all on function public.agreement_record_signature(uuid, text, text, text, text, text, text, text, uuid, text) from public, anon, authenticated;
revoke all on function public.agreement_update_unsigned(uuid, text, jsonb, text, boolean) from public, anon, authenticated;
revoke all on function public.agreement_supersede(uuid, uuid) from public, anon, authenticated;
grant execute on function public.agreement_record_signature(uuid, text, text, text, text, text, text, text, uuid, text) to service_role;
grant execute on function public.agreement_update_unsigned(uuid, text, jsonb, text, boolean) to service_role;
grant execute on function public.agreement_supersede(uuid, uuid) to service_role;

-- באקט פרטי. public=false ⇒ אין URL ציבורי; אין מדיניות storage.objects
-- לבאקט הזה, ולכן רק מפתח השירות ניגש אליו.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('agreements', 'agreements', false, 10485760, array['image/png', 'application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
