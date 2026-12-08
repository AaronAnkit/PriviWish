# PriviWish v2 — rebuild plan

## Product decisions
- Product: customizable digital letters, wishes, memories, and interactive surprises.
- Accounts: required for creating/saving wishes in the first public release.
- Visual direction: multiple moods/themes, with an intimate editorial baseline.
- Launch target: February 14, 2027.

## Architecture
- Static frontend in `/v2`, initially HTML/CSS/vanilla JS to keep the migration small and retain the existing prototype.
- Vercel serves the app and preview deployments.
- Supabase Auth handles email/password accounts.
- Supabase Postgres stores user-owned drafts and wish metadata.
- RLS enforces owner access.
- Public recipient links use random IDs/slugs; recipient access should be implemented through an Edge Function or narrowly scoped RPC that returns only published fields.
- QR codes are generated from the public recipient URL.
- Payments/premium themes are out of scope for the first functional milestone.

## Milestones
1. Foundation: design system, live preview, auth UI, database schema and RLS (this branch).
2. Connect Supabase project; test sign-up/sign-in and draft creation.
3. Dashboard: list/edit/delete drafts; publish and unpublish.
4. Public recipient view by opaque slug; QR/download/share.
5. Complete themes, photos/music/interactive gift elements.
6. QA, accessibility, mobile testing, launch checklist.

## Supabase setup
1. Create a Supabase project.
2. Run `supabase/schema.sql` in SQL Editor.
3. Copy project URL and anon/publishable key into `v2/app.js`.
4. Configure email confirmation and redirect URLs for the Vercel preview and production domains.
5. Test with two accounts to verify RLS isolation.

Never put a Supabase service-role key in browser code. Public recipient reads must not be enabled by a broad anonymous table policy.
