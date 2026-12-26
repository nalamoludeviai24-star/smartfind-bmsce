# SmartFind BMSCE
React + Vite + Supabase starter for a BMSCE campus lost-and-found portal.

## Included
- BMSCE email sign-up/sign-in (`@bmsce.ac.in`)
- Lost/found reports with optional photo upload
- Shared item feed, search, type filter, My Reports and status updates
- Item details and private contact messages
- Text-similarity suggestions (not proof of a match)
- Supabase SQL schema, RLS policies and Storage setup
- Responsive UI and Vercel configuration

## Setup
1. Create a Supabase project at https://supabase.com.
2. In Supabase SQL Editor, run `supabase/schema.sql`.
3. Copy `.env.example` to `.env`; add your Supabase Project URL and anon/publishable key.
4. In Supabase Auth URL Configuration, add `http://localhost:5173` and your deployed Vercel URL to allowed redirects. Enable email confirmation.
5. Run `npm install` then `npm run dev`.
6. Deploy the repository to Vercel and add the same two environment variables.

Never put the Supabase service-role key in this frontend. Database policies require a confirmed `@bmsce.ac.in` email.
