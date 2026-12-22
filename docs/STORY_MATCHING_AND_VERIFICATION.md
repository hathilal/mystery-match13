# Story matching and campus verification

## Product flow

1. A student signs in using a campus email address.
2. The server checks the email domain against `public.campus_domains`. A Supabase email OTP proves control of that mailbox; it does not prove student status by itself. For stronger assurance, add an institution SSO integration or an administrator-reviewed enrollment check before setting `student_profiles.campus_verified_at`.
3. The student writes a story and explicitly opts in to AI matching. Stories are private by default.
4. The story remains in the pool until other verified students submit stories and opt in.
5. The server compares eligible stories using the OpenAI API and stores a small, explainable match record. The model must not infer sensitive traits or make eligibility/consent decisions.
6. Each person independently accepts or declines. A match is not a chat permission or identity reveal. Those need separate server-enforced consent transitions.

## Database setup

Run `supabase/migrations/202612220001_story_matching.sql` in the Supabase SQL Editor or through the Supabase CLI. Add the institution's exact approved email domain(s) to `campus_domains`; do not accept public domains such as gmail.com. Example:

```sql
insert into public.campus_domains (domain, institution_name)
values ('students.example.edu', 'Example University');
```

Replace the example with a domain confirmed by the institution. Do not guess a campus domain.

## Server configuration

Copy `.env.example` to `.env.local` and set the Supabase URL, anon key, service-role key and OpenAI API key. The service-role key and OpenAI key must remain server-only and must never use a `NEXT_PUBLIC_` prefix.

The `POST /api/matches/analyze` endpoint requires a signed-in user, a campus-verified profile, a submitted story and explicit matching consent. It only compares opted-in, verified profiles from the same campus domain. It stores candidate IDs, a score and concise explanation; it does not return another student's raw story.

## Important limitations / next implementation steps

- This is a backend foundation, not a complete verification product. A secure email OTP signup/callback flow and an institution-approved student-status verification process still need to be connected to the onboarding UI.
- The SQL schema intentionally has no client policy for inserting or changing match decisions. A separate authenticated server endpoint must implement independent accept/decline decisions and mutual-consent transitions.
- The service-role key bypasses RLS, so the matching route is security-critical. Add rate limiting, abuse monitoring, audit logging, prompt-injection tests and strict request quotas before public use.
- The route currently analyses the eligible pool when requested; a scheduled queue/worker should re-run comparisons as new stories arrive. Avoid repeatedly sending unchanged stories to the model by adding story-version comparison state and a job queue.
- Before sending real student stories to an external AI provider, disclose the processor, purpose, retention, deletion and opt-out behavior in a clear consent notice and obtain appropriate institutional/privacy approval.
- Add a delete-my-story and withdraw-from-matching workflow that removes pending match eligibility and handles already-created match records.
- Do not use AI scores as a scientific compatibility claim. Keep the score explainable, experimental and subordinate to user choice.
