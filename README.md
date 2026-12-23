# CUBEVERSE

A mobile-first, independent speedcubing community platform. CUBEVERSE is not affiliated with or endorsed by the World Cube Association (WCA).

## Stack
- Next.js App Router + TypeScript
- Responsive custom CSS with reduced-motion support
- Framer Motion and CSS 3D cube artwork
- Supabase Postgres/Auth (schema migration included)
- Vercel-ready deployment

## Current implementation
The repository contains the first frontend foundation and database schema. The leaderboard and event cards are intentionally marked as sample/preview content. Authentication, evidence uploads, record verification, live rankings, event registration, and admin moderation are not active until Supabase is configured and server-side workflows are implemented.

## Run locally
1. Install Node.js 20.9+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and set the Supabase project URL and anon key.
4. Run `npm run dev`.

## Supabase
Create a Supabase project, then apply `supabase/migrations/0001_initial_schema.sql` in its SQL Editor. Add the two public environment variables to your deployment. Never expose a service-role key in client-side code.

## Deploy to Vercel
Import this repository in Vercel, select the Next.js preset, add the environment variables, and deploy. Subsequent pushes to the default branch trigger deployments when the GitHub integration is enabled.

## Trust and records
- WCA results must remain sourced and labelled as WCA data.
- CUBEVERSE submissions are independent and are not official WCA records.
- User-submitted evidence requires a review workflow before a record is approved.
- AI may assist reviewers but must not independently certify disputed or official records.
- Do not publish private contact details or personal evidence without consent.

## Roadmap
1. Supabase project, auth, profiles and account settings.
2. Evidence upload storage with retention and access controls.
3. Record review queue, audit trail and moderator permissions.
4. Competition creation, registration, rounds and scramble management.
5. Live verified rankings with country/region/city filters.
6. Learning library, clubs, teams, notifications and PWA polish.