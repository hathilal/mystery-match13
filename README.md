# MYSTERY MATCH

A privacy-first, campus-exclusive social discovery experience. Built in phases; real student verification, matching, and messaging require a configured Supabase project.

## Status

Initial project setup is in progress. The first release will provide a polished interactive demo and a clearly separated Supabase integration path. Demo profiles are fictional and are not real students.

## Planned stack

- Next.js App Router + TypeScript
- Tailwind CSS + Framer Motion
- Supabase Auth, Postgres, Realtime, and Row Level Security
- Zod for validation

## Local development

```bash
npm install
npm run dev
```

Create `.env.local` from `.env.example` when configuring Supabase. Never expose a Supabase service-role key in the browser.

## Privacy and safety

- Mutual interest is required before a match can chat.
- Identity reveal is an explicit, mutual opt-in.
- Anonymous content requires reporting, blocking, and moderation controls before public launch.
- Do not use demo mode for real student data.
