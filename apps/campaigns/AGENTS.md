# apps/campaigns

One Next.js app that hosts every new Firefly campaign. The root `AGENTS.md` describes repo-wide conventions; this is the map. The runtime (backend selection, session, bridges, providers) is `@dimensiondev/campaign`; read its README first.

- **One campaign = one folder**, `src/app/<slug>/`: route, components, messages, images, fonts and theme together. Its `layout.tsx` is a root layout, so a campaign has its own `<html>`, fonts and stylesheet. There is no `src/app/layout.tsx`; do not add one.
- A campaign imports only its own folder, `#/shared/*` and packages. ESLint enforces it (`rules/eslint-campaign-boundaries.mjs`), so changing a new campaign never breaks an old one. To reuse something, copy it into your folder.
- `src/shared/` is app wiring only (`createCampaign`, `CampaignDocument`, `telemetry`, `site`). Reusable logic goes to `packages/campaign`.
- Import images from the campaign folder (`import hero from '#/app/<slug>/images/hero.jpg'`) instead of using `public/`, so they stay with it and get the `basePath` for free.
- `theme.css` is Tailwind v4 with `source(none)` + `@source './'`: only classes inside the campaign folder are generated.
- i18n is **next-intl**, not Lingui: `messages/{en,zh-Hans,zh-Hant}.json` per campaign, same keys in each. A campaign with more languages passes its own `locale` to `CampaignDocument` (see `hotpot`).
- An on-page language switcher switches the whole site, never only the campaign: call `switchSiteLocale` from `@dimensiondev/campaign/i18n/switchSiteLocale`, then `router.refresh()`, and resolve the locale from `APP_LOCALE_CHOICE_COOKIE`, then `LOCALE_COOKIE`. No language cookie of the campaign's own.
- Env comes from `@dimensiondev/envs/campaigns`, shared by all campaigns. Keep new keys optional, or one campaign's missing key breaks the others' build.
- Telemetry: `src/shared/telemetry.ts` has the events every campaign reports; the `activity` parameter tells campaigns apart. `lol-worlds` keeps its own enum from when it was a separate app (dictionary platform `lol-worlds-2026`).

## Start a campaign

1. `pnpm --filter @dimensiondev/firefly-campaigns new <slug>` copies `src/app/_starter` (a private folder, so it has no route).
2. `pnpm --filter @dimensiondev/firefly-campaigns dev`, then open `http://localhost:3008/campaigns-iframe/<slug>`. To see it embedded, point `/campaigns-iframe` at `http://localhost:3008/campaigns-iframe` in the git-ignored `rewrite.config.dev.json` next to `apps/web/.next-config/rewrite.config.json`.
3. Launch: create the backend activity named `<slug>` with `iframe` set to `/campaigns-iframe/<slug>`. `firefly.social/event/<slug>` then embeds it (`apps/web/src/app/[locale]/(event)/event/[name]`), with title and share card from the activity. No apps/web change is needed.
4. The site's floating Firefly Wallet and Firefly AI entries are hidden on campaign pages by default. A campaign that wants one turns it on in `apps/web/src/constants/campaignDock.ts`, which ships with the next web release. A campaign can open the wallet itself (`openFireflyPage`) either way.
5. Below 619px (`md` in apps/web) the modal on firefly.social has no close button, so the page needs its own back button: render `BackBar` from `@dimensiondev/campaign/components/BackBar` and pass the colours as classes. A custom bar calls `goBack` from `@dimensiondev/campaign/bridge/goBack`.

A deployed campaign is reachable by its direct URL before the activity exists. Do not merge anything that must stay secret.

## End a campaign

The backend `offline_time` replaces the page on firefly.social with the "ended" dialog. Keep the folder: ended campaigns stay here, and open at their direct URL, as a reference for the next one.

## Campaigns to borrow from

| Folder            | What it has                                                                                                                                                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `cs2`             | **Live until 2026-12-19.** Esports bracket (Swiss stages and playoffs) from PandaScore through its own route handler, matches linked to Polymarket, PnL leaderboard, join and share button, reward history. Notes in its `README.md` |
| `firefly-is-back` | Static notice (FW-8448), no sign-in and no data: on-page switcher for six languages, follows the language set in Firefly, else English. The smallest example                                                                         |
| `gta6`            | Polymarket market cards with live odds (no sign-in), odds ticker, countdown that follows the backend activity, CSS-only motion with reduced-motion fallbacks                                                                         |
| `hotpot`          | Quest giveaway: follow and share quests on X through the web and native bridges, step roadmap, winners per draw round, voucher dialog with a QR code to save, on-page switcher for six languages. Notes in its `README.md`           |
| `lol-worlds`      | Points contest: sign-up dialog with a wallet balance check, personal dashboard, paginated leaderboard with an own-rank bar, prize table, esports match list with live Polymarket prices over WebSocket. Backend: `/v1/lol-worlds/*`  |

## Deploy

One Vercel project, `firefly-social-campaigns` (`firefly-campaigns.firefly.social`), whose production branch is `main`: a merge is live at once, with no pick into `released`.

Vercel root directory is `apps/campaigns`. `vercel.json` runs a filtered pnpm install (avoids GitHub Packages deps the app does not need) and `.vercel-config/setup.sh` builds the workspace packages that export `dist/` before `next build`. Ignored Build Step builds only `main` and `released`, like the other projects, so PR branches get no preview.
