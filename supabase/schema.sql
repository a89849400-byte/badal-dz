-- ============================================================================
-- BadalDZ (بدّل) — Complete Production PostgreSQL Schema for Supabase
-- Run this entire script once in your Supabase Dashboard -> SQL Editor.
-- Safe to re-run (idempotent).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name_ar text not null,
  name_fr text not null,
  initials text not null default 'DZ',
  avatar_color text not null default 'bg-emerald-600',
  phone text not null default '',
  wilaya_code text not null default '16',
  bio_ar text not null default 'عضو جديد في منصة بدّل.',
  bio_fr text not null default 'Nouveau membre sur BadalDZ.',
  role text not null default 'user' check (role in ('user', 'admin')),
  account_status text not null default 'active' check (account_status in ('active', 'suspended')),
  verification_status text not null default 'unverified' check (verification_status in ('unverified', 'pending', 'verified')),
  verification_note text,
  verified_phone boolean not null default false,
  verified_id boolean not null default false,
  rating numeric(3, 2) not null default 5.00 check (rating >= 0 and rating <= 5),
  review_count integer not null default 0 check (review_count >= 0),
  response_rate integer not null default 100 check (response_rate >= 0 and response_rate <= 100),
  member_since text not null default extract(year from now())::text,
  completed_deals integer not null default 0 check (completed_deals >= 0),
  trust_score integer not null default 72 check (trust_score >= 0 and trust_score <= 100),
  created_at timestamptz not null default now(),
  last_login_at timestamptz default now()
);

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title_ar text not null,
  title_fr text not null,
  description_ar text not null default '',
  description_fr text not null default '',
  category text not null check (category in ('phones', 'cars', 'electronics', 'furniture', 'fashion', 'appliances', 'real_estate', 'tools')),
  type text not null check (type in ('sale', 'exchange', 'both', 'free')),
  condition text not null check (condition in ('new', 'like_new', 'good', 'fair')),
  price_dzd bigint check (price_dzd is null or price_dzd >= 0),
  exchange_for_ar text,
  exchange_for_fr text,
  wilaya_code text not null,
  commune_ar text not null default '',
  commune_fr text not null default '',
  images text[] not null default '{}',
  featured boolean not null default false,
  status text not null default 'active' check (status in ('active', 'sold', 'swapped')),
  moderation_status text not null default 'approved' check (moderation_status in ('approved', 'pending', 'rejected')),
  moderation_note text,
  views integer not null default 1 check (views >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_listings_owner on public.listings(owner_id);
create index if not exists idx_listings_wilaya on public.listings(wilaya_code);
create index if not exists idx_listings_category on public.listings(category);
create index if not exists idx_listings_moderation on public.listings(moderation_status, status, created_at desc);

create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table if not exists public.exchange_offers (
  id uuid primary key default gen_random_uuid(),
  target_listing_id uuid not null references public.listings(id) on delete cascade,
  offered_listing_id uuid not null references public.listings(id) on delete cascade,
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  to_user_id uuid not null references public.profiles(id) on delete cascade,
  cash_difference_dzd bigint not null default 0,
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'counter_offer', 'completed', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_exchange_offers_from on public.exchange_offers(from_user_id);
create index if not exists idx_exchange_offers_to on public.exchange_offers(to_user_id);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  updated_at timestamptz not null default now(),
  unique (listing_id, buyer_id, seller_id)
);

create index if not exists idx_conversations_buyer on public.conversations(buyer_id);
create index if not exists idx_conversations_seller on public.conversations(seller_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation on public.messages(conversation_id, created_at asc);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('scam', 'spam', 'wrong_price', 'prohibited', 'other')),
  details text not null,
  status text not null default 'open' check (status in ('open', 'investigating', 'resolved', 'dismissed')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reports_status on public.reports(status, created_at desc);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title_ar text not null,
  title_fr text not null,
  body_ar text not null,
  body_fr text not null,
  type text not null default 'system' check (type in ('offer', 'moderation', 'verification', 'system', 'chat')),
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name_ar text not null,
  actor_name_fr text not null,
  action_ar text not null,
  action_fr text not null,
  target_label text not null,
  severity text not null default 'info' check (severity in ('info', 'warning', 'success')),
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);

create table if not exists public.platform_settings (
  key text primary key,
  require_listing_approval boolean not null default false,
  allow_registrations boolean not null default true,
  announcement_active boolean not null default false,
  announcement_ar text not null default 'مرحباً بكم في بدّل — التبادل والبيع المباشر متاح الآن في جميع ولايات الجزائر الـ 58 بدون عمولة!',
  announcement_fr text not null default 'Bienvenue sur BadalDZ — Vente directe et troc disponibles dans les 58 wilayas sans commission !',
  support_phone text not null default '0550 00 00 01',
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (key)
values ('platform')
on conflict (key) do nothing;

-- ----------------------------------------------------------------------------
-- 2. SECURITY HELPER FUNCTIONS & TRIGGERS
-- ----------------------------------------------------------------------------

-- Non-recursive admin check (SECURITY DEFINER bypasses RLS safely)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and account_status = 'active'
  );
$$;

-- Auto-create profile row when a user signs up via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_initials text;
  v_phone text;
  v_wilaya text;
  v_colors text[] := array['bg-emerald-600', 'bg-emerald-700', 'bg-teal-700', 'bg-amber-600', 'bg-slate-700'];
begin
  v_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1));
  v_phone := coalesce(trim(new.raw_user_meta_data ->> 'phone'), '');
  v_wilaya := coalesce(nullif(trim(new.raw_user_meta_data ->> 'wilaya_code'), ''), '16');
  v_initials := upper(left(v_name, 2));

  insert into public.profiles (
    id, email, name_ar, name_fr, initials, avatar_color, phone, wilaya_code
  )
  values (
    new.id,
    new.email,
    v_name,
    v_name,
    v_initials,
    v_colors[1 + (abs(hashtext(new.id::text)) % array_length(v_colors, 1))],
    v_phone,
    v_wilaya
  )
  on conflict (id) do nothing;

  insert into public.notifications (user_id, title_ar, title_fr, body_ar, body_fr, type)
  values (
    new.id,
    'مرحباً بك في بدّل!',
    'Bienvenue sur BadalDZ !',
    'تم إنشاء حسابك بنجاح. وثّق رقم هاتفك وهويتك لرفع نقاط الثقة لديك.',
    'Votre compte est prêt. Vérifiez votre téléphone et identité pour booster votre score.',
    'system'
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent non-admin users from escalating their own role, suspension, KYC verified status, or trust score
create or replace function public.protect_profile_sensitive_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Only admins can change user role';
    end if;
    if new.account_status is distinct from old.account_status then
      raise exception 'Only admins can change account status';
    end if;
    if new.verified_id is distinct from old.verified_id then
      raise exception 'Only admins can change verified_id';
    end if;
    if new.verification_status = 'verified' and old.verification_status is distinct from 'verified' then
      raise exception 'Only admins can approve KYC verification';
    end if;
    if new.trust_score is distinct from old.trust_score and new.trust_score > old.trust_score + 8 then
      raise exception 'Invalid trust score modification';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_columns on public.profiles;
create trigger protect_profile_columns
  before update on public.profiles
  for each row execute function public.protect_profile_sensitive_columns();

-- Atomic public RPC to increment listing views
create or replace function public.increment_listing_views(target_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.listings
  set views = views + 1
  where id = target_id;
$$;

grant execute on function public.increment_listing_views(uuid) to anon, authenticated;

-- Helper RPC so authenticated users can notify all active admins (KYC, reports, pending listings)
create or replace function public.notify_admins(
  p_title_ar text,
  p_title_fr text,
  p_body_ar text,
  p_body_fr text,
  p_type text default 'system'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return;
  end if;
  insert into public.notifications (user_id, title_ar, title_fr, body_ar, body_fr, type)
  select id, p_title_ar, p_title_fr, p_body_ar, p_body_fr, p_type
  from public.profiles
  where role = 'admin' and account_status = 'active';
end;
$$;

grant execute on function public.notify_admins(text, text, text, text, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.favorites enable row level security;
alter table public.exchange_offers enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.platform_settings enable row level security;

-- profiles
drop policy if exists "profiles_public_read" on public.profiles;
create policy "profiles_public_read" on public.profiles
  for select using (true);

drop policy if exists "profiles_self_update" on public.profiles;
create policy "profiles_self_update" on public.profiles
  for update using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- listings
drop policy if exists "listings_read" on public.listings;
create policy "listings_read" on public.listings
  for select using (
    moderation_status = 'approved'
    or owner_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists "listings_insert" on public.listings;
create policy "listings_insert" on public.listings
  for insert with check (auth.uid() = owner_id);

drop policy if exists "listings_update" on public.listings;
create policy "listings_update" on public.listings
  for update using (auth.uid() = owner_id or public.is_admin())
  with check (auth.uid() = owner_id or public.is_admin());

drop policy if exists "listings_delete" on public.listings;
create policy "listings_delete" on public.listings
  for delete using (auth.uid() = owner_id or public.is_admin());

-- favorites
drop policy if exists "favorites_own_all" on public.favorites;
create policy "favorites_own_all" on public.favorites
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- exchange_offers
drop policy if exists "offers_read" on public.exchange_offers;
create policy "offers_read" on public.exchange_offers
  for select using (auth.uid() = from_user_id or auth.uid() = to_user_id or public.is_admin());

drop policy if exists "offers_insert" on public.exchange_offers;
create policy "offers_insert" on public.exchange_offers
  for insert with check (auth.uid() = from_user_id);

drop policy if exists "offers_update" on public.exchange_offers;
create policy "offers_update" on public.exchange_offers
  for update using (auth.uid() = from_user_id or auth.uid() = to_user_id or public.is_admin());

-- conversations
drop policy if exists "conversations_read" on public.conversations;
create policy "conversations_read" on public.conversations
  for select using (auth.uid() = buyer_id or auth.uid() = seller_id or public.is_admin());

drop policy if exists "conversations_insert" on public.conversations;
create policy "conversations_insert" on public.conversations
  for insert with check (auth.uid() = buyer_id);

drop policy if exists "conversations_update" on public.conversations;
create policy "conversations_update" on public.conversations
  for update using (auth.uid() = buyer_id or auth.uid() = seller_id or public.is_admin());

-- messages
drop policy if exists "messages_read" on public.messages;
create policy "messages_read" on public.messages
  for select using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
    or public.is_admin()
  );

drop policy if exists "messages_insert" on public.messages;
create policy "messages_insert" on public.messages
  for insert with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

drop policy if exists "messages_update_read" on public.messages;
create policy "messages_update_read" on public.messages
  for update using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

-- reports
drop policy if exists "reports_read" on public.reports;
create policy "reports_read" on public.reports
  for select using (auth.uid() = reporter_id or public.is_admin());

drop policy if exists "reports_insert" on public.reports;
create policy "reports_insert" on public.reports
  for insert with check (auth.uid() = reporter_id);

drop policy if exists "reports_admin_update" on public.reports;
create policy "reports_admin_update" on public.reports
  for update using (public.is_admin());

-- notifications
drop policy if exists "notifications_read" on public.notifications;
create policy "notifications_read" on public.notifications
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "notifications_insert" on public.notifications;
create policy "notifications_insert" on public.notifications
  for insert with check (auth.uid() is not null);

drop policy if exists "notifications_update" on public.notifications;
create policy "notifications_update" on public.notifications
  for update using (auth.uid() = user_id or public.is_admin());

-- audit_logs
drop policy if exists "audit_admin_read" on public.audit_logs;
create policy "audit_admin_read" on public.audit_logs
  for select using (public.is_admin());

drop policy if exists "audit_auth_insert" on public.audit_logs;
create policy "audit_auth_insert" on public.audit_logs
  for insert with check (auth.uid() is not null);

-- platform_settings
drop policy if exists "settings_public_read" on public.platform_settings;
create policy "settings_public_read" on public.platform_settings
  for select using (true);

drop policy if exists "settings_admin_write" on public.platform_settings;
create policy "settings_admin_write" on public.platform_settings
  for all using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. STORAGE BUCKET FOR LISTING PHOTOS
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-images',
  'listing-images',
  true,
  5242880,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

drop policy if exists "listing_images_public_read" on storage.objects;
create policy "listing_images_public_read" on storage.objects
  for select using (bucket_id = 'listing-images');

drop policy if exists "listing_images_auth_upload" on storage.objects;
create policy "listing_images_auth_upload" on storage.objects
  for insert with check (
    bucket_id = 'listing-images'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "listing_images_owner_delete" on storage.objects;
create policy "listing_images_owner_delete" on storage.objects
  for delete using (
    bucket_id = 'listing-images'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- ----------------------------------------------------------------------------
-- 5. SUPABASE REALTIME PUBLICATION
-- ----------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'exchange_offers'
  ) then
    alter publication supabase_realtime add table public.exchange_offers;
  end if;
end $$;
