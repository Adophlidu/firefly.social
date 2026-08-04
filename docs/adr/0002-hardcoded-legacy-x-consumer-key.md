---
status: accepted
---

# Detect Stale X Sessions by matching a hardcoded legacy consumerKey, not a "current key" env var

Supersedes ADR-0001's mechanism (the "client-side, not backend-driven" reasoning in ADR-0001 still holds; only the comparison target changes).

ADR-0001 compared each session's `consumerKey` against a public env var mirroring the _current_ developer account's client id (`NEXT_PUBLIC_TWITTER_CLIENT_ID`), flagging a session stale when it didn't match. We changed this to the inverse: `hasStaleTwitterConsumerKey` now compares against a single hardcoded constant, `LEGACY_TWITTER_CONSUMER_KEY`, the _known_ old developer-account key — a session is stale only when its `consumerKey` equals that literal value.

**Why**: we know the exact legacy key value, so there's no need to track "whatever the current key is" via an env var that ops must remember to keep in sync on every future rotation (ADR-0001's documented consequence). Hardcoding the one specific legacy value we're detecting removes that second source of truth and the associated fail-closed/fail-open env-var-misconfiguration question entirely — there's nothing to misconfigure.

**Consequence**: this detects exactly one specific past rotation. A future developer-account rotation would need its own new legacy-key constant (or a small list of them) rather than "just working" the way an env-var-based "current key" comparison would have. Given developer-account rotations are rare, this tradeoff was preferred over maintaining a permanently-synced env var.
