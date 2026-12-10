# Samjha Do (Help me understand)

Anyone can post a topic they don't understand, others tap **"Me too"**, and anyone
who knows it can explain it.

Built with React + Vite and Supabase. No login required.

## Stack

- React 19 + Vite (JavaScript)
- Supabase (`@supabase/supabase-js`) for data and realtime
- Deployed on Vercel

## Local setup

```bash
npm install
```

Copy `.env.example` to `.env.local` and fill in the values from your Supabase
project (Project Settings > API):

```env
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
```

`.env.local` is git-ignored. Never use the `service_role` key in this app.

## Database setup

Run `supabase-setup.sql` once in the Supabase Dashboard > SQL Editor to create the
tables, row-level security policies, and realtime publication.

Optionally run `supabase-seed.sql` to add sample topics, explanations, and "Me too"
counts for a demo. It only inserts rows, changes no schema, and is safe to re-run.

## Scripts

```bash
npm run dev      # start the dev server
npm run build    # production build
npm run preview  # preview the production build
npm run lint     # lint
```
