# SKIT — profile platform rebuild

A fresh React/Vite rebuild of SKIT based on the supplied screen recording and project brief.

## Included
- Y2K-inspired landing page and registration/sign-in modal
- Multi-user profile model with username URLs (`/username`)
- Dashboard and page editor (profile, links, music, style, Discord)
- Live profile preview and public profile pages
- Free limits: 1 GB, 2 songs, 3 links; Premium limits: 5 GB, 10 songs, 15 links, Discord
- Dismissible Premium promotion at the top of the editor; dismissal lasts for the browser session
- Premium information page and clear checkout-not-connected notice
- Supabase schema with basic row-level security policies
- Local-browser demo mode when Supabase environment variables are absent

## Run locally

1. Install Node.js 20 or newer.
2. In this folder run `npm install`.
3. Copy `.env.example` to `.env` and add your Supabase project URL and anon key (optional for demo mode).
4. Run `npm run dev` and open the local URL printed by Vite.

Without Supabase keys, sign-up and sign-in use localStorage for a browser-only demo. This is not production authentication and accounts will not sync between devices.

## Connect Supabase

1. Create a Supabase project.
2. Open SQL Editor and run `supabase/schema.sql`.
3. Copy Project URL and anon/public key into `.env` as shown in `.env.example`.
4. In Supabase Auth, configure allowed redirect URLs for your production domain and local development URL.
5. For production, add server-side validation for username availability, profile quotas, file uploads, and Premium entitlements. The browser must never be trusted to grant Premium status.

## Deploy to GitHub Pages

This is a Vite single-page app configured for a root-domain deployment (`base: '/'`). Build with `npm run build`, then publish the `dist/` folder using GitHub Actions or your preferred Pages workflow. The included `public/404.html` forwards deep profile routes back to the SPA so `/username` resolves on GitHub Pages. If the repository is a project site under `username.github.io/repo/`, change Vite `base` to `/repo/` and adjust the fallback accordingly.

## Important production notes

- GitHub Pages is static hosting. Supabase (or a separate backend) provides authentication and persistent data.
- Add a Supabase Storage bucket and signed upload flow before offering real image/audio uploads. The current editor accepts public image/audio URLs.
- Premium checkout is intentionally not wired. Connect Stripe or another provider through a trusted server/edge function, then verify webhook signatures before granting Premium entitlements.
- The current demo mode stores passwords in localStorage for demonstration only. Do not use demo mode for real accounts.
- The Free/Premium limits are represented in the interface; enforce them again in backend policies/functions before launch.
