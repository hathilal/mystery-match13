# MYSTERY MATCH

A privacy-first, campus-exclusive social discovery experience. Built in phases; real student verification, matching, and messaging require a configured Supabase project.

## Status

The frontend now includes a hybrid discovery experience: compatibility radar, personality Match Lab, Blind Link walkthrough, side quests, outgoing signals, and a mutual-connection preview. Demo profiles are fictional and are not real students. Local demo state is stored in the browser; no live matching or messaging is active.

## Matching model (frontend prototype)\n\nThe demo ranks fictional profiles using configurable weights for shared interests (30%), compatible intentions (25%), onboarding vibe fit (20%), and Match Lab answer signals (25%). This is a playful recommendation heuristic, not a validated psychological or romantic compatibility measure. A real implementation must calculate eligibility and mutual matches server-side.\n\n## Frontend routes\n\n- `/` — signal/noir landing page\n- `/enter` — pseudonymous onboarding and optional 18+ confirmation for romantic discovery\n- `/space` — hybrid discovery and matching experience\n\n## Planned stack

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
