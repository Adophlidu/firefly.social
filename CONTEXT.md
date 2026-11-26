# Firefly Social

Multi-chain Web3 social platform (Next.js) unifying Farcaster, Bluesky, Lens, X/Twitter, and EVM/Solana wallets under one account.

## Language

**Stale X Session**:
The connected X (Twitter) account's session payload carrying a `consumerKey` (developer-account app key) that matches a known, hardcoded legacy value (see `LEGACY_TWITTER_CONSUMER_KEY` in `apps/web/src/components/TwitterDeveloperAccountBanner.tsx`) rather than the current developer account. Unlike Lens/Farcaster/Bsky, X supports only a single connected account per Firefly user (the generic multi-account `accounts: []` shape in `ProfileState` is legacy scaffolding shared across sources, not an active X capability), so checking `currentProfileSession` covers the whole X connection, not one of several. Surfaced to the user as a non-dismissible notice banner prompting reconnection; the rest of the app remains usable while the notice is showing.
_Avoid_: expired session, invalid token (those describe token expiry/auth failure, a different condition from a developer-account mismatch). Note: the `accounts: []` remark is X-specific; for Farcaster, Lens and Bluesky the array is the live multi-account mechanism.

**Firefly Social Account**:
The Lens account the backend auto-creates in the background for every Firefly user (`POST /v2/lens_account/create`, backfilled for old users via a server-side job), independent of whatever Lens account a user may separately connect themselves. Modeled in code as `Source.FireflyLens`, its own store/session holder, and its own session-client pair — deliberately decoupled from `Source.Lens`/`useLensProfileStore` so it can't be swapped in as the user's "current" Lens account. Used today to publish **Takes** and their replies (and the earlier Orb/FIFA comments); planned as the platform's own identity for DMs/Tips, and eventually a full social provider with its own posts/feed. Registered in `ProfileSource` (reachable via the generic dispatchers) but not in `SocialSource` (never shown in the connect/picker UI) until that provider work happens — see `docs/adr/0003-standalone-firefly-lens-account.md`.
_Avoid_: internal Lens account, managed Lens account, ff-\<uid\> account (prior ad hoc naming, identified only by handle-string convention before this account got its own store), Firefly account (see below — different concept)

**Firefly account**:
The core Firefly platform account/session (uid, wallet, email signup) — `Source.Firefly`, `useFireflyProfileStore`. Not Lens-based and unrelated to the Firefly Social Account above; the similar names are a known collision risk, which is why the Lens-based one is named `FireflyLens` in code rather than `FireflySocial`.
_Avoid_: confusing with Firefly Social Account

**Source**:
The master enum of where content or an identity comes from (`packages/enums`): the four social networks, the Firefly account, wallets, articles, tokens, DAOs, prediction markets, perps and feed pseudo-sources. Use the derived unions in code: `SocialSource` (Farcaster, Lens, Twitter, Bsky: full posting providers, shown in pickers), `ProfileSource` (everything with a session store), `ProfilePageSource`, `LoginSource`.
_Avoid_: platform, network (a `NetworkType` is `ethereum | solana`), provider (the implementation object, not the identifier)

**Current profile**:
The profile and session a per-source store (`createProfileState`) currently acts as; `null` while the store hydrates. Each `ProfileSource` has its own store and its own current profile; there is no single global "current user" beyond the Firefly account.
_Avoid_: current user, logged-in user (say which source; `useIsLogin(source)` vs `useIsLoginFirefly()` are different checks)

**Account** (store entry):
An `{ profile, session, fireflySession?, origin }` entry in a store's `accounts` array; one Firefly account can hold several accounts per source (except X).
_Avoid_: using "account" for the Firefly account itself without qualifying it

**Club**:
The user-facing and URL name (`/club/[source]/[id]`) for a network channel; only Farcaster has them today.
_Avoid_: channel in UI copy and URLs (fine in code, where the provider methods are `getChannel*`)

**Mirror**:
The canonical name for a repost across networks (`PostType.Mirror`, `mirrorPost`); displayed as "Recast" on Farcaster.
_Avoid_: repost, recast in code

**Firefly Wallet**:
The Privy embedded wallet served by `apps/wallet` inside the `/wallet-iframe` frame, signing through the Firefly backend's Privy proxy. Distinct from the user's own connected wallets (AppKit/wagmi in apps/web), which the backend labels by `WalletSource`.
_Avoid_: connected wallet, external wallet (those are the user's own), MPC wallet (implementation detail)

**Proxy wallet**:
The per-user Polymarket wallet the backend manages for betting (`accountQuery.data.proxyAddress`); every `bet.*` route requires the V2 upgrade to have created it.
_Avoid_: bet wallet, Polymarket account

**Red Packet / Lucky Drop**:
The same feature: an on-chain gift attached to a post (`RedPacketModal`, `rpPayload`). Code says red packet (`rp`), some UI and analytics say Lucky Drop.

**Take**:
A top-level Lens post (root or quote) published by the Firefly Lens app through the user's Firefly Social Account, carrying LTP-1 data: a sorted `tags[]` set plus one `ltp1.context` attribute about a prediction market, prediction trade, perps market, perps trade, on-chain asset or token swap. Web shows a post as a Take only when it comes from the Firefly Lens app and its context parses (`readTakeContext`); every Takes list sorts its posts into Takes and plain comments with `toTakeListItem`. No Firefly backend index exists; every Takes list is a Lens tag query (`docs/adr/0012-takes-on-lens-tag-protocol.md`).
_Avoid_: comment, Orb comment, trading comment (older names kept only in the env var `NEXT_PUBLIC_TRADING_COMMENTS` and the URL value `comments`)

**Take reply**:
A plain Lens comment on a Take, published through the same Firefly Social Account with no LTP-1 tags, so it nests under its Take and never appears in a tag query on its own.
_Avoid_: Take (a reply is not one), comment without qualification

**Legacy comment**:
A post on a Takes surface that is not a Take: an Orb comment written with the `lpt1` scheme before LTP-1, or another app's post that carries matching tags. Rendered as a plain comment cell.
_Avoid_: Take

**Takes surface**:
A page tab that lists Takes about one target: the prediction event, perps market and token pages (URL values `comments` for compatibility). Home (For you, Following) and the Firefly profile list Takes too but are not about one target.
_Avoid_: Comments tab

**LTP-1** (Lens Tag Protocol 1):
The shared protocol (private repo `DimensionDev/Lens_Tag_Protocol`) web and Android use for Takes: tag grammar, the six context types and the `ltp1.context` envelope. Code: `apps/web/src/helpers/ltp1/` (the protocol); Firefly's Take logic on top of it is in `apps/web/src/helpers/takes/`.
_Avoid_: LPT-1, lpt1 (the legacy scheme below; one-letter transposition)

**`lpt1`**:
The earlier Firefly "Lens Post Tag Protocol" of Polymarket Orb comments (`apps/web/src/helpers/lpt1.ts`), still read for old comments and dual-written on prediction-event Takes for iOS/Orb.
_Avoid_: confusing with LTP-1; using it for new data (the compose fields that carry Take data are `takeTags`/`takeAttributes`)

**`firefly.position`**:
A Firefly-only JSON attribute on a Take holding the author's position snapshot at publish time; outside LTP-1, which forbids position data in contexts. Shown only while the live position lookup is pending or failed.
_Avoid_: position context, live position

**Tier** (deployment):
`production`, `canary` (a `bump-version-*` release branch) or `staging` (any other deployment), decided in `apps/web/.next-config/rewrites.config.ts`; each tier rewrites the iframe paths to the matching wallet/dm/chat deployment.
_Avoid_: environment (that word is used for the zod-validated env vars), preview (Vercel's term for what Firefly calls staging)
