# MYSTERY MATCH

MYSTERY MATCH is a story-led campus social discovery product. Students create pseudonymous identities, submit private stories and opt in to AI-assisted introductions after campus email verification.

## Product experience

- **Editorial landing page and onboarding** — alias, personality, interests and connection intentions.
- **Campus email verification** — allowlisted campus domains and one-time email codes through Supabase Auth.
- **Private story submission** — a student's story is stored privately and only enters matching after explicit AI-processing consent.
- **Asynchronous matching queue** — a story can wait until other verified, opted-in students submit theirs.
- **AI story analysis** — server-side OpenAI comparison for shared signals and conversation starters. Raw stories are not returned to other students.
- **Mutual-consent discovery** — AI suggestions are not a chat or identity-reveal permission. Independent acceptance and server-enforced reveal flows remain separate requirements.
- **The Listening Room** — four campus-only pseudonymous conversation rooms. Participants see aliases, not each other’s campus email or legal identity. Messages are served through authenticated server routes, refreshed every five seconds, and can be reported. The platform retains account-linked records for safety; this is anonymity between participants, not invisibility to the operator.
- **The Unknown Table** — an opt-in, same-campus blind introduction queue. Students are paired under aliases, receive a shared conversation prompt, and must independently accept before an introduction becomes mutual. Pending introductions expire after 15 minutes; mutually accepted conversations remain available for seven days.
- **Existing discovery prototype** — Signal Map, Radar, Match Lab, 11:11 Transmission, Mystery Missions, Observatory and other local demo experiences remain available.

## Backend foundation added

- SQL schema and RLS policies: `supabase/migrations/202612220001_story_matching.sql`\n- Anonymous room schema and rate guard: `supabase/migrations/202612220002_anonymous_rooms.sql`
- Blind introduction schema and campus matching function: `supabase/migrations/202612220003_blind_introductions.sql`
- Private conversation, reporting, blocking and mutual reveal schema: `supabase/migrations/202612220004_blind_conversations.sql`
- Private conversation API: `app/api/introductions/conversation/route.ts`\n- Room API: `app/api/rooms/messages/route.ts` and `app/api/rooms/report/route.ts`\n- Listening Room UI: `/listening-room`
- Blind introduction UI and API: `/unknown-table` and `/api/introductions`
- Campus email OTP endpoints: `app/api/verification/start/route.ts` and `app/api/verification/confirm/route.ts`
- Verification UI: `/verify`
- Private story submission endpoint and UI: `/api/stories/submit` and `/story`
- AI matching endpoint: `/api/matches/analyze`
- Setup and privacy notes: `docs/STORY_MATCHING_AND_VERIFICATION.md`

## Important verification distinction

An OTP to an approved institutional email proves control of that mailbox. It does **not** independently prove current enrollment or student status. The campus allowlist must be maintained by an authorized administrator. For stronger assurance, integrate institution SSO or an enrollment-check process before describing accounts as enrollment-verified. Do not add public email domains to the allowlist.

## Required configuration

Copy `.env.example` to `.env.local` and provide:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only)
- `OPENAI_API_KEY` (server only)
- Optional `OPENAI_MATCHING_MODEL`

Never expose the service-role or OpenAI key through a `NEXT_PUBLIC_` variable.

## Setup

1. Create/configure a Supabase project and enable email OTP authentication.
2. Run the SQL migration in the Supabase SQL Editor or with the Supabase CLI.
3. Insert the institution's exact approved email domain(s) into `campus_domains`.
4. Configure the environment variables and email OTP template in Supabase.
5. Test verification, story submission, opt-out, RLS and AI analysis using test accounts before using real student data. Apply migrations in numeric order, including `202612220004_blind_conversations.sql`.

## What is not production-complete yet

- The institution's real approved email domain is not configured in this repository; an administrator must add it.
- Email OTP verifies mailbox control, not enrollment. Institution SSO or an approved enrollment check is still needed for stronger student verification.
- The current analysis endpoint runs when a user requests it. A scheduled queue/worker should automatically process newly eligible stories, deduplicate by story version and apply quotas.
- The Listening Room and Unknown Table migrations have to be applied to Supabase and the service environment configured before these experiences work. The current UI polls for new messages every five seconds; it is not a WebSocket realtime feed. Reports are stored, but a staffed moderation queue, response SLAs, audit tooling, message retention/deletion policy and appeals workflow are still required before public use.\n- The Listening Room is pseudonymous between participants, not anonymous to the platform. The server associates messages with authenticated accounts for safety and same-campus access control.
- The Unknown Table supports queueing, pairing, mutual acceptance, private post-acceptance messages, message reports, persistent user-level blocks and optional mutual reveal of user-entered labels. It polls every four seconds; it is not WebSocket chat. Reports are stored but no staffed moderation console, response SLA or appeals workflow exists yet. Mutual reveal only shares the labels users enter; it does not expose legal names or account details.
- AI scores are experimental suggestions, not scientific compatibility measurements.
- The old Radar, map, missions and several other surfaces still contain fictional/local demo data. They must not be mistaken for live matching or multiplayer.

## Stack

- Next.js App Router + TypeScript
- Supabase Auth, Postgres and RLS
- OpenAI API called from a server route
- React, CSS design system, Framer Motion and Lucide

## Local development

```bash
npm install
npm run dev
```
