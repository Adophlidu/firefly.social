# LoL Worlds 2026 — Firefly Prediction Campaign (FW-8287)

Standalone Next.js 16 landing page for the LoL Worlds 2026 points contest
(dynamic-ratio points prediction tournament), embedded into firefly.social
through the campaign iframe infra — same shape as `the-international-2026`.

- **Embed path**: `https://firefly.social/event/lol-worlds` → `RoutedActivityIframeModal`
  → this app under `/lol-worlds-iframe` (rewrites configured in
  `apps/web/.next-config/rewrite.config.json`).
- **Dev port**: 3006 (`pnpm --filter @dimensiondev/firefly-lol-worlds-2026 dev`).
  For embedded QA add `"/lol-worlds-iframe": "http://localhost:3006/lol-worlds-iframe"`
  to `apps/web/.next-config/rewrite.config.dev.json` (git-ignored).

## Modules

1. **Hero** — key art, status badges, countdown, join CTA, tournament strip.
2. **My Dashboard** — profile / points / PnL / rank KPI cards (or the signup CTA).
3. **Prize Matrix** — 1st 35% (min $3,000) · 2nd 20% (min $1,500) · 3rd 10%
   (min $800) · 4th–10th (min $200 each) + bounty pool.
4. **Active Markets** — LoL matches from `POST /v1/polymarket/sports/list`
   (league slug `league-of-legends`) with live moneyline prices over the
   Polymarket CLOB market WebSocket; team click → wallet bet deep-link.
5. **Leaderboard** — paginated points table + sticky own-rank bar.
6. **Signup modal** — Predict-wallet USDC ≥ $100 check, ±$100 stepper,
   ratio `R = deposit / 100`, rules, join.

## Points backend (FW-8288)

The scoring/leaderboard backend is **not started**. The typed client in
`src/services/points` proposes the `/v1/polymarket/activity/points/*` family
and serves deterministic mock data while `NEXT_PUBLIC_POINTS_MOCK=1`
(default outside production). Flip the flag off once the real endpoints ship
and align the DTO mappers (`mapProfileDto` / `mapRankItemDto`) — they are the
single place to adjust.

## Env

See `.env.example`: `NEXT_PUBLIC_GA_ID` (telemetry), `NEXT_PUBLIC_POINTS_MOCK`,
`NEXT_PUBLIC_API_URL` (defaults api-dev outside production). All values are
read through `@dimensiondev/envs/lol-worlds-2026`.
