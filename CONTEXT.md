# Firefly Social

Multi-chain Web3 social platform (Next.js) unifying Farcaster, Bluesky, Lens, X/Twitter, and EVM/Solana wallets under one account.

## Language

**Stale X Session**:
The connected X (Twitter) account's session payload carrying a `consumerKey` (developer-account app key) that matches a known, hardcoded legacy value (see `LEGACY_TWITTER_CONSUMER_KEY` in `hasStaleTwitterConsumerKey.ts`) rather than the current developer account. Unlike Lens/Farcaster/Bsky, X supports only a single connected account per Firefly user (the generic multi-account `accounts: []` shape in `ProfileState` is legacy scaffolding shared across sources, not an active X capability), so checking `currentProfileSession` covers the whole X connection, not one of several. Surfaced to the user as a non-dismissible notice banner prompting reconnection; the rest of the app remains usable while the notice is showing.
_Avoid_: expired session, invalid token (those describe token expiry/auth failure, a different condition from a developer-account mismatch)

**Firefly Social Account**:
The Lens account the backend auto-creates in the background for every Firefly user (`POST /v2/lens_account/create`, backfilled for old users via a server-side job), independent of whatever Lens account a user may separately connect themselves. Modeled in code as `Source.FireflyLens`, its own store/session holder, and its own session-client pair — deliberately decoupled from `Source.Lens`/`useLensProfileStore` so it can't be swapped in as the user's "current" Lens account. Used today to author Orb/FIFA comments; planned as the platform's own identity for DMs/Tips, and eventually a full social provider with its own posts/feed. Registered in `ProfileSource` (reachable via the generic dispatchers) but not in `SocialSource` (never shown in the connect/picker UI) until that provider work happens — see `docs/adr/0003-standalone-firefly-lens-account.md`.
_Avoid_: internal Lens account, managed Lens account, ff-\<uid\> account (prior ad hoc naming, identified only by handle-string convention before this account got its own store), Firefly account (see below — different concept)

**Firefly account**:
The core Firefly platform account/session (uid, wallet, email signup) — `Source.Firefly`, `useFireflyProfileStore`. Not Lens-based and unrelated to the Firefly Social Account above; the similar names are a known collision risk, which is why the Lens-based one is named `FireflyLens` in code rather than `FireflySocial`.
_Avoid_: confusing with Firefly Social Account
