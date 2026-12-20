# بدّل — BadalDZ

Algeria's #1 Marketplace for Buying, Selling, and Exchanging (Bartering) Used Products across all **58 Wilayas**.

- **Live Demo URL:** `https://a89849400-byte.github.io/badal-dz/`
- **Repository:** `https://github.com/a89849400-byte/badal-dz`

## Features

- **Liquid Glass UI Design System**: Translucent frosted glassmorphism (`backdrop-filter: blur(18px)`), ambient emerald / warm amber-sand / slate mesh gradients, subtle 3D pointer tilt cards, and spring micro-animations via Framer Motion.
- **Light Frost & Dark Obsidian Glass**: Seamless two-state theme toggle with zero-FOUC `<meta name="color-scheme">` bootstrap and cross-tab sync.
- **Bilingual AR (RTL) & FR (LTR)**: Instant language switcher dynamically updating `<html dir="rtl" | "ltr" lang="ar" | "fr">`, using `Thmanyah Sans` & `Thmanyah Serif Display` (loaded via `@dawod/thmanyah-font-web` CDN; see [Thmanyah font license](https://font.thmanyah.com/licenses) before commercial use) for Arabic and `Plus Jakarta Sans` for French & DZD pricing.
- **All 58 Algerian Wilayas**: Searchable wilaya selector (`01` Adrar through `58` El Meniaa) with authentic communes.
- **Smart Exchange (المقايضة / التبادل) Engine**: Propose swaps from your own active listings with optional cash difference (`0`, `+ DZD`, `- DZD`) and track offers through `Pending → Accepted → Counter-Offer → Completed`.
- **4-Step Fluid Post Ad Wizard**: Drag-and-drop multi-photo upload with client-side WebP compression, wilaya/commune cascade, and live preview card.
- **Product-Linked Chat Drawer**: Conversation threads with quick-reply chips in Arabic & French and simulated seller responses.
- **Real-Website Authentication (`#/login`, `#/register`)**: Full Sign In, Sign Up, Forgot Password reset flow, Remember Me session persistence, show/hide password toggles, and post-interaction validation.
  - **Demo Member Account:** `amine@badaldz.dz` / `User@1234`
  - **Demo Admin Account:** `admin@badaldz.dz` / `Admin@1234`
- **User Dashboard (`#/dashboard`)**: 5 tabs — My Ads (with moderation badges), Favorites, Exchange Offers (with custom DZD counter-offers & 4-stage tracker), Notifications, and Profile & Security Settings (edit profile, change password, demo phone OTP `123456`, submit National ID KYC).
- **Admin Command Center (`#/admin`)**: Role-guarded 6-tab panel — Overview & Analytics (KPIs, Category & Wilaya charts), Listings Moderation (approve/reject/feature/delete), Users & KYC Verification (approve/reject KYC, promote/demote role, suspend/reactivate), Reports & Safety Queue, Exchanges Monitor, and Platform Settings (live site-wide announcement banner, ad approval toggle, registration toggle, JSON export, reset demo DB, audit log).
- **Real Supabase Backend + Local Fallback**: Integrated with `@supabase/supabase-js` (`PostgreSQL`, `Auth`, `Storage`, `RLS`, and `Realtime` chat/notifications/offers). See [`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md) for the 3-step setup (`supabase/schema.sql` + GitHub Repository Secrets). When Supabase keys are not yet configured, it seamlessly falls back to an IndexedDB v2 (`badaldz_db`) + `localStorage` preview database with 20 listings, 9 users, 3 reports, 4 exchange offers, 5 notifications, and audit logs.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npx tsc --noEmit
npm run build
npm run preview
```

## GitHub Pages Deployment

The project is pre-configured with `base: './'`, `HashRouter`, and `.github/workflows/deploy.yml`. Pushing to `main` automatically builds and deploys `./dist` to GitHub Pages.

```bash
git add .
git commit -m "feat: initial BadalDZ marketplace"
git push -u origin main
```

In your repository settings on GitHub, ensure **Settings → Pages → Build and deployment → Source** is set to **GitHub Actions**.
