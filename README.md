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
- **User Dashboard**: Manage active listings (edit, mark sold/swapped, reactivate, delete), favorites, incoming/outgoing exchange offers, and Trust Score.
- **Client-Side Full-Stack Layer**: IndexedDB (`badaldz_db`) + `localStorage` fallback pre-seeded with 18 realistic Algerian listings, behind an async `src/services/api.ts` adapter ready to swap to Supabase / Firebase / REST via `VITE_API_PROVIDER`.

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
