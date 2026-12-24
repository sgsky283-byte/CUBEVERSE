# CUBEVERSE

A mobile-first, independent speedcubing community platform. CUBEVERSE is not affiliated with or endorsed by the World Cube Association (WCA).

## Stack
- Next.js App Router + TypeScript
- Responsive custom CSS with reduced-motion support
- Framer Motion and CSS 3D cube artwork
- Supabase Postgres/Auth with versioned SQL migrations
- Vercel deployment

## Current implementation
- Cinematic landing page and a new platform hub at `/portal`.
- Account sign-up/sign-in interface and email confirmation callback route.
- Supabase schema for profiles, competitions, registrations, record submissions, reviews and private evidence storage.
- Community foundation: clubs, teams, memberships, moderated posts, comments, notifications, tutorials, announcements and competition rounds.
- RLS is enabled on all new public tables, with explicit grants and ownership policies.
- The homepage leaderboard and event preview remain sample/preview content. They are not live rankings or real event listings.
- Record review UI, live rankings, complete competition operations, moderator console and other workflows still require implementation and end-to-end testing.

## Run locally
1. Install Node.js 20.9+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. Run `npm run dev`.

## Supabase migrations
Apply migrations in order:
1. `0001_initial_schema.sql`
2. `0002_optimize_rls_and_registration.sql`
3. `0003_community_learning_and_event_operations.sql`
4. `0004_cover_foreign_key_indexes.sql`

Never expose a service-role or secret key in client-side code. Keep authorization in database policies or trusted server-side code. Email redirect allowlists must include the deployed `/auth/callback` URL before confirming the email flow in production.

## Deploy to Vercel
Use the Next.js preset and set the two public Supabase environment variables. Automatic deployments on Git pushes require the GitHub connection to be enabled in Vercel.

## Trust and records
- WCA results must remain sourced and labelled as WCA data.
- CUBEVERSE submissions are independent and are not official WCA records.
- User-submitted evidence remains private until a trusted review process approves the submission.
- AI may assist reviewers but must not independently certify disputed or official records.
- Do not publish private contact details or personal evidence without consent.

## 40-stage roadmap
See [docs/ROADMAP_40_STAGES.md](docs/ROADMAP_40_STAGES.md) for the staged build and release rules.


## Platform verification

The account, record submission, rankings, moderation, competitions, clubs, learning, notifications, and portal routes are implemented. Production build verification is tracked through GitHub Actions; deployment status is checked separately in Vercel. WCA results are not represented as CUBEVERSE records.
