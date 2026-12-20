# Supabase Backend Setup — BadalDZ (بدّل)

BadalDZ ships with a full production **Supabase** integration (`PostgreSQL`, `Auth`, `Storage`, `Row Level Security`, and `Realtime`). Until you add your Supabase project keys, the app safely falls back to the local IndexedDB v2 preview database.

Follow these **3 steps** to go live with real persistent data:

## Step 1 — Run the PostgreSQL Schema

1. Create a free project at [https://supabase.com/dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor → New query**.
3. Copy the entire contents of [`supabase/schema.sql`](./supabase/schema.sql) and click **Run**.

This creates:
- All 10 tables (`profiles`, `listings`, `favorites`, `exchange_offers`, `conversations`, `messages`, `reports`, `notifications`, `audit_logs`, `platform_settings`).
- Safe non-recursive `public.is_admin()` helper + Row Level Security (RLS) policies on every table.
- Automatic `handle_new_user()` profile trigger on `auth.users`.
- `protect_profile_sensitive_columns()` trigger preventing privilege escalation.
- `increment_listing_views` & `notify_admins` RPCs.
- Public `listing-images` Storage bucket (5 MB max, WebP/JPEG/PNG) with owner-scoped upload policies.
- Realtime publication for `messages`, `notifications`, and `exchange_offers`.

*(Tip: Under **Authentication → Providers → Email**, you can disable "Confirm email" during testing so new sign-ups log in immediately, or leave it enabled for production email verification. Also add `https://a89849400-byte.github.io/badal-dz/` to **Authentication → URL Configuration → Redirect URLs**.)*

## Step 2 — Promote Your First Admin Account

1. Sign up normally in BadalDZ (`#/register`) with your email.
2. Run this SQL in Supabase **SQL Editor**:

```sql
update public.profiles
set role = 'admin',
    verification_status = 'verified',
    verified_id = true,
    verified_phone = true,
    trust_score = 100
where email = 'your-email@example.com';
```

## Step 3 — Connect Environment Variables & GitHub Pages

### Local Development
Copy `.env.example` to `.env.local` and fill in your credentials from **Supabase Dashboard → Project Settings → API**:

```bash
cp .env.example .env.local
```

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
```

### Live GitHub Pages Deployment
Add the same two keys as **Repository Secrets**:
1. Open `https://github.com/a89849400-byte/badal-dz/settings/secrets/actions`
2. Add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Re-run the latest GitHub Actions workflow (or push a commit to `main`). The `.github/workflows/deploy.yml` file automatically injects those secrets at build time and deploys BadalDZ connected to your live Supabase backend!

*(Once connected, the footer automatically updates to show live Supabase mode, demo login buttons are hidden, chat switches to real Supabase Realtime, and uploaded photos are stored in the `listing-images` Storage bucket.)*
