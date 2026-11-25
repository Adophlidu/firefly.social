# Firefly domain model

What the product is and how its pieces fit, for anyone (human or agent) picking up a task without prior context. Extracted from the code on 2026-09-14; every section names the files it was read from, so verify there when something looks off and fix this file in the same PR. Terms are defined in `CONTEXT.md`; layers and rules in `docs/architecture.md`.

## 1. Product surfaces

Firefly (firefly.social) lets one **Firefly account** act on several social networks and wallets at once. The main site (`apps/web`) hosts the feeds, profiles, compose, search, notifications and prediction markets, and embeds three other apps in same-origin iframes through `@dimensiondev/iframe-bridge`:

| Surface                      | App           | Mounted at                                                                                            | Backend                                                |
| ---------------------------- | ------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Wallet, betting, perps, swap | `apps/wallet` | `/wallet-iframe` (iframe id `firefly-wallet-iframe`, `apps/web/src/components/FireflyWallet.tsx`)     | Firefly API + Privy + Polymarket + Hyperliquid         |
| Direct messages              | `apps/dm`     | `/dm-iframe` on the `/messages` page and the floating panel (`DmEmbed.tsx`, `DirectMessagePanel.tsx`) | Orb chat (`@dimensiondev/orb-chat`), Supabase Realtime |
| AI chat                      | `apps/chat`   | `/chat-iframe` on `/chat`                                                                             | `eve` agent backend (`NEXT_PUBLIC_EVE_HOST`)           |
| Design catalog               | `apps/ui`     | `/ui`                                                                                                 | none                                                   |

The rewrites that map those paths to the deployed apps per tier are in `apps/web/.next-config/rewrite.config.json`; the same file lists other externally hosted paths (`/prophet-iframe`, `/world-cup-iframe`, `/perp-kline-chart`, `/onramp`, `/about`, ...). Native mobile apps (iOS/Android) load web pages in a WebView and talk to them through `@dimensiondev/native-bridge`; the web app also supports "app scan login" (log in on desktop by scanning a QR with the phone app, `apps/web/src/services/loginWithAppScan.ts`).

## 2. Sources

`Source` (`packages/enums/src/index.ts`) is the master enum of "where something comes from": the four social networks, the Firefly account itself, wallets, articles, tokens, DAOs, prediction markets, perps, and feed pseudo-sources such as `Posts`, `Notifications`, `Activities`. Derived unions matter more than the master enum:

- `SocialSource = Farcaster | Lens | Twitter | Bsky`: the networks with a full posting provider and a place in pickers. Canonical order: `SORTED_SOCIAL_SOURCES = [Twitter, Lens, Farcaster, Bsky]` (`packages/constants/src/computed.ts`).
- `ProfileSource`: everything that owns a session and a profile store (the four above plus `Firefly`, `FireflyLens`, `Telegram`, `Apple`, `Google`, `Email`).
- `Source.FireflyLens` is the **Firefly Social Account**: a Lens account the backend creates for every user, used for Orb comments and planned as Firefly's own identity. It is a `ProfileSource` but never a `SocialSource`, so it is reachable through the generic dispatchers but never shown in connect/compose pickers (ADR 0003).
- Per-capability allow-lists (`ENABLED_SCHEDULE_POST_SOURCES`, `ENABLED_REPLY_SOURCES`, `SORTED_CHANNEL_SOURCES = [Farcaster]`, `SUPPORTED_FRAME_SOURCES`, ...) live next to the ordering constants. Check them before assuming a feature works on every network.
- URL slugs are `SourceInURL`; `x` and `far` are accepted aliases. Resolvers: `apps/web/src/helpers/resolveSource.ts` and `packages/web3/src/resolvers/`.
- `WalletSource` is the provenance of a wallet connection as reported by the backend (user wallet vs `Particle`/`Privy` custodial), not a login method.

## 3. Accounts and sessions

- **Firefly account**: `FireflySession` (`apps/web/src/providers/firefly/Session.ts`) carries the legacy v1 token, the JWT v3 pair (`accessToken` 1 h, `refreshToken` 7 d, rotated) and the account id. `fireflySessionHolder` (`providers/firefly/SessionHolder.tsx`) wraps `FireflyAuthClient` from `@dimensiondev/auth`, which owns rotation and cross-tab coordination; the same `firefly-state` localStorage entry is read by the wallet, DM and chat apps. `NEXT_PUBLIC_FIREFLY_JWT_V3` is the master switch between v3 and legacy.
- **Binding**: social logins, wallets and third-party identities bind _into_ the Firefly account (`services/bindFireflySession.ts`, `services/verifyAndBindWallet.ts` for SIWE-style wallet proofs). `FireflyAlreadyBoundError` means the identity belongs to another account.
- **Per-source stores**: every `ProfileSource` has a Zustand store made by `createProfileState` (`apps/web/src/store/useProfileStore/`): `accounts: Account[]`, `currentProfile`, `currentProfileSession`, `status`. The `accounts` array is the live multi-account mechanism for Farcaster, Lens and Bluesky; X allows one account per user. "Current profile" is null while the store is still hydrating.
- **Session classes** (`providers/<source>/Session.ts`): Farcaster's token is the signer private key; Lens carries a refresh token and identity token (the DM app parses this exact serialized format, change both together); X is OAuth 1.0a with the consumer secret hidden client-side (`HIDDEN_SECRET`) and every call re-signed by `apps/web/src/app/api/twitter/**`; Bluesky's tokens are owned by the `@atproto` SDK. `SessionFactory` deserializes the `type:profileId:token:...` wire format.
- **Login flows** (`apps/web/src/modals/LoginModal/`): Farcaster via Warpcast signer grant, Firefly relay/sponsorship or recovery phrase (`FarcasterSignType`); Lens via a wallet signature through Privy; X via NextAuth; Bluesky via app password (+2FA); Google/Apple via NextAuth, Telegram and Email via the Firefly API. All converge on `addAccount` in `services/account.ts`.
- **Two notions of logged in**: `useIsLogin(source)` means a social profile exists; `useIsLoginFirefly()` means a Firefly session exists. The `firefly_session_hint` cookie (JS-written from the persisted Firefly session, `0`/`1`) is the only login signal the server has: `proxy.ts` uses it to route `/` and to send signed-out document navigations to the routes in `constants/signedInOnlyRoutes.ts` straight to `/signup?next=<path>` (anything but `1` counts as signed out; `/signup` returns to `next` once a session is confirmed). `SignedInSlot` / `useSignedInSlotState` are the client guards that avoid layout shift.
- **Logout**: `removeAllAccounts` (`services/account.ts`) clears local stores synchronously first, then runs remote sign-outs, so a failing remote call can never skip a later cleanup.

## 4. Posts, compose and content

- `Post` (`apps/web/src/providers/types/SocialMedia.ts`) is one shape for all networks with per-network fields annotated; only three thread levels render (`root → commentOn → post`). `PostType = Post | Comment | Quote | Mirror`; "mirror" is the canonical name for a repost, shown as "Recast" on Farcaster.
- The provider interface is exported as `Provider` from `providers/types/SocialMedia.ts` and implemented per network in `providers/<network>/SocialMedia.ts`; `resolveSocialMediaProvider` dispatches by `SocialSource`. X is a runtime proxy that tries the official API, then Nitter (logged-out/SSR reads), then Koo (metered scraper, last resort).
- **Compose** is a modal, not a route. `CompositePost` (`apps/web/src/types/compose.ts`) tracks `postId`, `parentPost` and `postError` per `SocialSource`, so one composed thread publishes to several networks and fails independently (`services/crossPost.ts`, per-network `postTo<Network>.ts`). Drafts are local (`useComposeDraftStore`) or cloud (`providers/firefly/cloud-draft/`, shared with the mobile apps). Scheduled posts go through the Firefly API (`providers/firefly/post/`) and need a password.
- Channels are called **clubs** in URLs and UI (`/club/[source]/[id]`); only Farcaster has them today.
- Long-form **articles** (Paragraph, Mirror, Matters) are `Source.Article`; **Frames / mini apps** are Farcaster-only (`packages/miniapps`, `workers/frame`, `workers/snap`).
- `@dimensiondev/markup` is the future single content model (parsers + entity detection) rendered by `@dimensiondev/ui/MarkupRenderer`; it is not wired into an app yet.

## 5. Wallet, betting, perps

- **Firefly Wallet** is a Privy embedded wallet. Signing goes through the Firefly backend's Privy proxy (`apps/wallet/src/providers/firefly/privyWallet.ts`, `/v1/privy/...`); the web app reaches it through bridge methods (`FIREFLY_WALLET_EVM_RPC`, `SOLANA_RPC`, `SIGN_MESSAGE`, ...) implemented in `apps/wallet/src/components/FireflyWalletIframeBridge.ts`. A free-gas path tries sponsored ERC-20 transfers first.
- Auth inside the wallet: the shared Firefly session, a Privy login, and an optional 6-digit **PIN** (`apps/wallet/src/constants/pinCode.ts`, hashed with `@dimensiondev/md5` before the API, flag `NEXT_PUBLIC_PIN_CODE`).
- **Betting** (`bet.*` routes) is **Polymarket**: Gamma/Data/CLOB APIs proxied by `apps/wallet/src/routes/api/polymarket*.ts`, plus Firefly's own endpoints for orders, positions, deposits and a per-user **proxy wallet**; every bet route sits behind `V2UpgradeCheck`. Share images are generated by the host web app.
- **Perps** (`perps.*` routes) is **Hyperliquid**: UI in `apps/wallet/src/components/Perps/`, pure logic in `packages/perps`, market data and trading in the published `@dimensiondev/perps-core` / `perps-react` / `kline-*` packages (GitHub Packages). Deposits bridge USDC on Arbitrum via Relay (`apps/wallet/src/constants/hyperliquid.ts`).
- **Chains**: EVM list and Solana ids in `packages/web3/src/chains/`; the backend identifies Solana mainnet by SLIP-44 `501` while the app uses `101`.
- **Geoblocking**: `GET /v1/geoblock` decides `bets`, `swap`, `perps` per region, fail-open (`packages/constants/src/geoblock.ts`, hooks in `apps/wallet/src/hooks/useGeoblock.ts` and `apps/web/src/hooks/useGeoblock.ts`).
- **Red packets / Lucky Drop** (two names for one feature) are on-chain gifts attached to posts: `apps/web/src/modals/RedPacketModal/`, `providers/ethereum` and `providers/solana`.

## 6. Direct messages and chat

- DM identity is the **Lens** profile's wallet address; messages go through Orb's Cloud Functions via the host proxy `/api/orb/chat`, realtime via Supabase. The DM app never touches `window.parent`: every host call is in `apps/dm/src/bridge/host.ts`, and Lens session refresh is delegated to the host (`DM_REFRESH_LENS_SESSION`). Feature switch: `NEXT_PUBLIC_DM` (off in production by default).
- AI chat (`apps/chat`) streams from the `eve` agent; model per turn via `x-firefly-model`; client-side tool schemas in `packages/ai-client-tools`. Feature switch: `NEXT_PUBLIC_CHAT`.

## 7. The Firefly backend and the request path

- API hosts: `FIREFLY_ROOT_URL = https://api.firefly.land` (dev: `api-dev.firefly.land`), switched by `NEXT_PUBLIC_FIREFLY_DEV_API` through `apps/web/src/settings/index.ts`. Media on `media.firefly.land`. All hosts in `packages/constants/src/static.ts`.
- `apps/web/src/providers/firefly/` is the BFF client (~90 endpoint modules). `FireflyFetcher.ts` defines the fetch contract; per-request fetchers strip any inherited `Authorization` header.
- Env: `packages/envs` validates two zod schemas per app, `internal` (server secrets: OAuth keys, `NEXTAUTH_SECRET`, signer mnemonic, `FIREFLY_JWT_SECRET`, Orb keys) and `external` (`NEXT_PUBLIC_*` switches with defaults). Server secrets only populate when `typeof window === 'undefined'`; see the comment in `packages/envs/src/web.ts` for the Next 16.3 pitfall (FW-8040).
- `apps/web/src/proxy.ts` (Next 16 middleware): disabled-route 404s, perps redirects, `/following/posts` login gate (document navigations only, never prefetches), locale rewrite to `/{locale}/...`, CSP, legacy redirects, canonical profile/club/post/token URLs, referral tracking (`?sid=`). It never sets cookies on HTML responses because that would disable Vercel CDN caching; locale is written by a server action and geo is fetched from `/api/geo`.
- Route handlers under `apps/web/src/app/api/`: the X proxy (~45 routes), NextAuth, Warpcast signer flows, `api/rpc` (a zod-validated facade over the social providers, max 299 ids), OG images (Satori), Orb, Polymarket, `api/stream` (HLS proxy with an SSRF allow-list), `api/polymarket/share-image` (server-rendered Polymarket share card), `api/beacon/exceptions`.
- Cloudflare Workers under `firefly.r2d2.to/*` (see `workers/AGENTS.md`) back link previews, OG/oembed, Farcaster frames and snaps, identity lookups for Bluesky/X/ENS, token data, media upload to S3 and more; apps call them through `@dimensiondev/workers-client`.

## 8. Feature flags and settings

- `apps/web/src/constants/featureFlags.ts` has five flags: `messages` (`NEXT_PUBLIC_DM`), `perpetuals` (`NEXT_PUBLIC_PERPS_FEATURES`), `farcasterRecoveryPhrase` (`NEXT_PUBLIC_FARCASTER_RECOVERY_PHRASE`), `comments` (`NEXT_PUBLIC_TRADING_COMMENTS`) and `activationGuide` (`NEXT_PUBLIC_ACTIVATION_GUIDE`, the first-session guide card).
- Every other switch is a `NEXT_PUBLIC_*` in `packages/envs/src/web.ts` (`z.nativeEnum(STATUS)` with a default) read at the call site: `CHAT`, `NITTER`, `KOO_SOCIAL`, `FRAME*`, `SNAP`, `POLL`, `SCHEDULE_POST`, `SHORT_LINK`, `TELEMETRY`, `TIPS`, `PIN_CODE`, `WALLET_MIX`, `LENS_SIGNUP`, `FARCASTER_SIGNUP`, ... Wallet flags are in `packages/envs/src/wallet.ts`.
- Runtime user settings: `usePreferenceStore`, `useThemeModeStore` (`light | dark | default`, mirrored to the `firefly_root_class` cookie for SSR), `useDeveloperSettingsStore` (`developmentAPI`).

## 9. Route groups in apps/web

`src/app/[locale]/`: the app shell (the centered frame, the navigation sidebar and the content column) mounts once in `app/layout-body.tsx` above every route group and picks its mode from the group segment in `helpers/resolveAppShellMode.ts`, so a navigation between groups changes the sidebar in place instead of remounting it; each route group's `layout.tsx` fills the content column. A page gets its chrome from the group it sits in, never from pathname checks. `(normal)` is the three-column layout (navigation sidebar, content column, right aside from the `@sidebar` slot, `@modal` for intercepted photo and campaign routes) with inner groups that choose the content header: `(tabs)` renders the navigator tabs (discover and following feeds, notifications, bookmarks, predictions, clubs, tx, intent), `(detail)` renders none (post, article, profile, prediction events, auth error), `(token)` is a detail without the compose button, `(search)` adds the search bar and the `@subnav` slot, `(explore)` adds the search bar and the explore subnav. `(wide)` is the full-width column (messages, chat); `(perps)` the full-width column next to the compact, icon-only sidebar (perpetuals); `(settings)` the settings pages; `(event)` campaign microsites (FIFA, TI2026, prediction campaigns) with their own header and aside. `(whiteboard)` has no sidebar: `signup` and the legal pages render edge to edge, `(internal)` (frame, desktop login, telegram login, app-scan redirect) keeps the centered frame. The browser-only singletons (wallet iframe, iframe bridge, notification listener) mount once in `app/layout-body.tsx` above every group as well. `src/app/i/[hash]` resolves short links. Locale is always the first segment; `proxy.ts` adds it.

## 10. Releases and environments

- `main` is the integration branch; `released` carries what is in production. `create-released-pull-request.yml` (manual) bumps every app's version, opens `chore(release): ...` PRs from `main` (major/minor) or from `released` (patch = hotfix), and points `canary.firefly.social` at the `bump-version-*` branch.
- Deployment tiers in `apps/web/.next-config/rewrites.config.ts`: `production` (Vercel production), `canary` (a `bump-version-*` branch), otherwise `staging`. Each tier rewrites the iframe paths to the matching wallet/dm/chat deployments. A web Preview always embeds the `main` (staging) wallet; to test a feature branch's wallet inside the web Preview, set `PREVIEW_WALLET_ORIGIN` on the web Vercel project as a Preview variable scoped to that branch (value: the wallet's branch alias, e.g. `https://firefly-social-wallet-git-<branch>-dimension-dev.vercel.app`) and redeploy the web Preview. It is ignored on canary and production.
- apps/web, apps/wallet, apps/dm and apps/ui deploy on Vercel (`vercel.json` + `.vercel-config/setup.sh` build the packages and workers' types first). Workers deploy from `deploy-workers.yml` on push to `main`. Packages publish to GitHub Packages via `publish-packages.yml`. The maintenance bot commits lingui/prettier output on pushes to `main` and `released`.
- Telemetry (`providers/telemetry/`, flag `NEXT_PUBLIC_TELEMETRY`) and exception reporting (`@dimensiondev/exception-tracker`, production only) are the observability layer; there is no Sentry.

## Answered by the team (2026-09-14)

- **DM group chat**: not supported in `apps/dm` today. `ChannelType = 'group'` exists only in the Orb type model; the group-chat implementation lives in a separate PR that cannot merge until the backend changes its stack.
- **apps/chat deployment**: its own Vercel project, configured in the Vercel console; that is why apps/chat has no `vercel.json` in the repo.
- **apps/wallet build on Vercel**: its own Vercel project (`firefly-social-wallet`, team `dimension-dev`, framework preset `nitro`, Node 24). nitro auto-detects Vercel and emits the Build Output API: `.vercel/output` with one Node SSR function (`__server.func`) plus static assets, so the app is server-rendered, not a static SPA. Domains: `firefly-social-wallet.firefly.social` and a `released`-branch alias.
- **`workers/iframe-blocker` route**: the wrangler route `/iframe-block*` and the Hono mount `/iframe-blocker` both match production traffic; the names differ, nothing is broken.
