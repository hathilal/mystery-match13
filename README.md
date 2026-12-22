# MYSTERY MATCH

MYSTERY MATCH is a campus-exclusive social discovery concept built around pseudonymous identities, curiosity-led introductions, shared missions and mutual consent.

## Current frontend experience

- **Landing experience** — editorial identity system, custom dossier hero, protocol, archive, network feature index and privacy principles.
- **Pseudonymous onboarding** — alias, personality vibe, interests and connection intentions. Optional romantic discovery has a frontend 18+ confirmation gate; this is not age verification.
- **Signal Map** — filterable, sortable abstract constellation with linked nodes, profile dossiers and explainable demo-fit details. It does not use or expose physical location.
- **Compatibility Radar** — transparent heuristic recommendations with fictional demo profiles.
- **Match Lab** — scenario-based answers that influence the demo recommendation order.
- **11:11 Transmission** — rotating prompt archive, local anonymous-response preview and a private in-session transmission log.
- **Mystery Missions** — staged co-op mission walkthroughs with team roles, choices, progress and a local completion state. No second student is connected.
- **Confession Observatory** — local anonymous-note wall and reaction preview.
- **Campus Pulse** — illustrative, non-live community activity cards.
- **Blind Link** — guided anonymous introduction walkthrough.
- **Reveal Room** — two simulated independent consent choices before a demo reveal.
- **Signals and Connections** — local signal state and fictional mutual-connection preview.

## Demo limitations

This repository currently contains a frontend prototype. It does not provide real student accounts, campus verification, live matching, real messaging, real-time transmissions, or a production moderation service. Demo profiles and Campus Pulse numbers are fictional placeholders. Some interactions are stored only in browser state/local storage or the current page session. The two-player mission and anonymous transmission experiences are simulations, not multiplayer or shared campus broadcasts. Do not use the demo to collect real student personal information.

## Product principles

1. Pseudonymous by default.
2. No private chat before mutual interest.
3. No identity reveal without two independent, explicit yeses.
4. Blocking, reporting, moderation and appeals are launch requirements, not optional enhancements.
5. No public exact-location tracking.
6. Romantic discovery is optional and must be restricted to verified eligible adults in a production backend.
7. Community metrics must be aggregated with minimum group-size thresholds to protect privacy.

## Matching prototype

The demo recommendation heuristic uses shared interests (30%), compatible intentions (25%), onboarding vibe fit (20%) and Match Lab answer signals (25%). These weights are illustrative product logic, not a scientifically validated measure of compatibility. Production matching and eligibility must be enforced server-side.

## Stack

- Next.js App Router + TypeScript
- React
- CSS design system
- Lucide icons
- Supabase packages are present as future backend foundations; no production Supabase integration is active.

## Local development

```bash
npm install
npm run dev
```

Create `.env.local` from `.env.example` when implementing Supabase. Never expose a Supabase service-role key in browser code.

## Before public launch

- Implement verified campus membership and secure authentication.
- Define a minimal, privacy-reviewed student profile schema.
- Enforce match and reveal consent with server-side authorization and auditable state transitions.
- Build private messaging with abuse controls and user-controlled retention.
- Build reporting, blocking, moderation queues, appeals and escalation.
- Verify adult eligibility server-side for any romantic-discovery feature.
- Add rate limits, spam prevention, CSRF protections and security tests.
- Conduct accessibility, performance, privacy and threat-model reviews.
- Replace all fictional profiles and illustrative metrics with consented, verified data.
