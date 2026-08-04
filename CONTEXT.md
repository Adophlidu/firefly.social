# Firefly Social

Multi-chain Web3 social platform (Next.js) unifying Farcaster, Bluesky, Lens, X/Twitter, and EVM/Solana wallets under one account.

## Language

**Stale X Session**:
The connected X (Twitter) account's session payload carrying a `consumerKey` (developer-account app key) that matches a known, hardcoded legacy value (see `LEGACY_TWITTER_CONSUMER_KEY` in `hasStaleTwitterConsumerKey.ts`) rather than the current developer account. Unlike Lens/Farcaster/Bsky, X supports only a single connected account per Firefly user (the generic multi-account `accounts: []` shape in `ProfileState` is legacy scaffolding shared across sources, not an active X capability), so checking `currentProfileSession` covers the whole X connection, not one of several. Surfaced to the user as a non-dismissible notice banner prompting reconnection; the rest of the app remains usable while the notice is showing.
_Avoid_: expired session, invalid token (those describe token expiry/auth failure, a different condition from a developer-account mismatch)
