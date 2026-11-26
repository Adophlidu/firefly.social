# Takes are Lens posts tagged with the Lens Tag Protocol, read without a backend

- Status: accepted
- Date: 2026-11-26
- Related: 0003 (the Firefly Lens account Takes publish through); Jira FW-8380; PRs #12397, #12115, #12405 (+ #12407, #12408, #12409), #12410, #12414, #12416; #12424 pending

## Context

FW-8380 shipped **Takes**: short posts about a prediction market, a perps market, a token or one of the user's trades, listed on Home, on the Firefly profile and on the prediction-event, perps and token pages. Before it, web wrote "Orb comments" on Polymarket events with a Firefly-specific tag scheme (`lpt1/*`, `apps/web/src/helpers/lpt1.ts`) that iOS/Orb read. The Android app meanwhile implemented the shared **Lens Tag Protocol 1** (LTP-1, private repo `DimensionDev/Lens_Tag_Protocol`, `LENS_CONTEXT_PROTOCOL.md`, v1.0): a sorted `tags[]` set for querying plus one `ltp1.context` JSON attribute that a reader parses locally (spec §1, §9).

The Firefly backend has no Takes endpoint or index, so every list is a Lens GraphQL `posts` query. Android is a second writer and reader of the same posts, and where the spec and Android disagree, a post written to one is invisible to the other. The decisions below record what web does about each of these facts. Where open PR #12424 (`fix/fw-8380-take-layout`) changes a rule, the rule is stated as #12424 leaves it and marked "(#12424)".

## Decision

### 1. What a Take is

A Take is a top-level Lens post (`PostType.Root` or `PostType.Quote`) published by the Firefly Lens app through the user's Firefly Lens account (ADR 0003), carrying LTP-1 data: the derived tag set and exactly one `ltp1.context` attribute whose first context is one of six types: `polymarket-market`, `polymarket-trade`, `hyperliquid-perp-market`, `hyperliquid-perp-trade`, `onchain-asset`, `token-swap` (`LTP1_TAKE_TYPE_TAGS` in `apps/web/src/helpers/ltp1/queries.ts`, parsed by `readLtp1Context` in `apps/web/src/helpers/ltp1/contexts.ts`). A reply to a Take is a plain Lens comment through the same account, with no LTP-1 tags (`buildTakeReplyOptions` in `apps/web/src/components/Takes/takeActions.ts`), so it nests under its parent and never matches a surface's tag query. The author's position at publish time rides a separate `firefly.position` JSON attribute, because the spec forbids position data inside contexts (`FIREFLY_POSITION_ATTRIBUTE_KEY` in `apps/web/src/helpers/takes/fireflyPosition.ts`).

### 2. No backend: every list is a Lens tag query

| List                                | Query                                                                                                                                                                                                |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home For you, Following; profile    | `buildTakesPostsFilter` (`apps/web/src/providers/lens/getLensTakes.ts`): `apps: [Firefly]`, `postTypes: [Root, Quote]`, `oneOf` the six type tags, `authors` for Following and profile; page size 10 |
| Prediction event, perps, token tabs | `getLensTakesByTags` (`apps/web/src/providers/lens/getLensTakesByTags.ts`) with the per-surface filter from `ltp1/queries.ts`; page size 50; `postTypes: [Root, Quote]` (#12424); no `apps` filter   |
| Take detail page                    | the ordinary post detail route; `readTakeDetailContext` (`apps/web/src/helpers/takes/take.ts`) decides whether to present the post as a Take                                                         |

Constraints this imposes, each verified against the live API or the code:

- A tag filter takes exactly one mode, `all` or `oneOf`, with 1 to 10 values (spec §2; the API answers "Cannot specify more than one of one_of, all, or one_of_prefix"). A surface that needs "entity tag OR legacy tag" uses `oneOf` and cannot also require a type tag.
- Lens feeds tag filters to PostgreSQL `to_tsquery`; one value containing `:` or another tsquery operator makes the whole query fail (`PgError db error: syntax error in tsquery`). Query builders drop such values (`ltp1PerpsRawEntityTag` in `ltp1/interop.ts`, `TSQUERY_OPERATOR_PATTERN` in `ltp1/queries.ts`).
- There is no server-side "author holds a position" or "about this outcome" filter. The Takes tab filter decides per loaded post on the client (`apps/web/src/helpers/takes/takesFilter.ts`, `apps/web/src/components/Takes/hooks/useFilteredTakes.ts`): while fewer than 10 posts match it fetches further pages on its own, at most 5 per filter change, then the list offers a manual Load more, which grants another 5.
- Following lists Takes by the Lens accounts of the wallets the viewer follows on Firefly, from `/lens/account/list` (`apps/web/src/providers/firefly/endpoint/getFollowingLensAccounts.ts`); the backend caps that list at 50 and Lens rejects an `authors` filter over 50, so Following never covers more than 50 authors.
- For you has no account-score floor. Android asks for `accountScore.atLeast = 9000` on its Lens feeds; the Firefly-managed accounts that publish Takes score far below it, so the floor would empty the feed. This is a product decision.

### 3. Trust model

Web treats a post as a Take when `post.app.address` is the Firefly Lens app (`FIREFLY_LENS_APP_ADDRESS`, `isFireflyLensAppPost` in `takes/take.ts`) **and** its context parses. App attribution may not prove origin: as of 2026-11-26 the Lens API reports that app with `verificationEnabled: false` and `hasAuthorizationEndpoint: false`. Enabling app verification is an open operational action, not something web can do.

Independently of the app, the context is written by the author's client, so every free-text field in it is author-controlled. Web therefore never presents context text as verified fact:

- The trader name on a quoted trade comes from a lookup of the trading wallet's linked identity (`useWalletSocialIdentity` in `TakeTraderRow`), not from `creatorIdentities.identities.name` (#12424). The wallet address itself still comes from the context.
- A Trade action opens exactly what the card shows: a prediction trade card takes its title and outcome from the live event (`resolveTakePolymarketTradeView`, #12424) and opens the event, never an order, until the event lists that condition; a swap card resolves both symbols by chain + address (`useTakeSwapAssetSymbol`, natives from chain metadata) and offers no Trade, so no prefill, while either is unresolved (#12424).
- The post's own position snapshot (`firefly.position`, or the legacy `lpt1` position tags and attributes) shows only while the live lookup is pending or failed, never for an author the lookup resolved to "no Firefly wallet" or "holds nothing" (`resolveTakeBadgeSource` in `apps/web/src/helpers/takes/takeBadges.ts`, #12424).

Two gaps remain. A quoted trade itself is not verified: its wallet, amounts, price and time come from the context, so a crafted Take can attribute a trade that never happened to a real wallet, and the name lookup will then show that wallet's real identity next to it. And Home and profile restrict to the Firefly app server-side, while the detail-page tabs do not filter by app and render another app's tagged posts as plain legacy comments (`PlainCommentCell` in `TakesSurface`).

### 4. Interop with the Android app

Web reads both forms and writes a superset wherever the spec and Android differ. The shims that are a constant or a small function live in `apps/web/src/helpers/ltp1/interop.ts`; the ones that are a branch inside a builder or reader stay there, marked `// Android interop:` (files below are under `apps/web/src/helpers/`):

| Shim                                                                                                                                                                              | Reason                                                                                                                                                      | Where                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Perps entity tag written twice: digest `ltp1/entity/<SHA-256 of ltp1:entity:hyperliquid:mainnet:perp:<index>>` and raw `ltp1/entity/<coin>`; raw omitted for HIP-3 names with `:` | web wrote the digest since FW-8341; Android writes the raw coin name; a `:` breaks the tag query (§2)                                                       | `ltp1PerpsEntityTags`, `ltp1PerpsQueryFilter`                   |
| Both network tags `ltp1/network/hyperliquid` and `ltp1/network/hyperliquid-mainnet`                                                                                               | the spec and Android use the first, web's earlier comments the second                                                                                       | `LTP1_NETWORK_HYPERLIQUID_TAGS`                                 |
| Perps market `asset` and `market` on the typed context and on the untyped companion; the reader prefers the companion                                                             | the spec (§8.9.5) puts them in the companion, Android reads only the typed object                                                                           | `ltp1PerpsEnvelope`, `parseHyperliquidPerpMarket`               |
| `eip155:<chain>/slip44:60` for the native coin of every EVM chain                                                                                                                 | outside the spec's native registry (BTC, ETH on mainnet, SOL only), but what Android writes, so both apps' Takes about BNB, POL etc. meet on one token page | `resolveLtp1EvmNativeAsset`                                     |
| Solana context `network` is the bare `solana`; `solana:5eyk…` stays inside asset ids                                                                                              | spec §4.1                                                                                                                                                   | `LTP1_SOLANA_NETWORK`, `LTP1_SOLANA_ASSET_NAMESPACE`            |
| Token symbol queries ask for both label slugs: the spec's (NFKC, whitespace to `-`) and Android's (every run of non-`[a-z0-9]` to `-`)                                            | the two apps slug symbols with punctuation differently                                                                                                      | `ltp1TokenSymbolQueryFilter`                                    |
| Identity platform `twitter` read as `x`; web writes `x`                                                                                                                           | spec §4.4 says `x`, Android writes `twitter`                                                                                                                | `parseIdentity` in `ltp1/contexts.ts`                           |
| Perps trade `leverage` written only when it is an integer                                                                                                                         | the spec allows fractions, but Android decodes `leverage` as `Int` and drops the whole Take otherwise                                                       | `buildLtp1PerpTradePayload` in `ltp1/producers/perps.ts`        |
| Android's "unknown" defaults read as absent: `leverage: 0`, swap `timestamp: 0`, `platform: {}`, asset `decimals: 0` (the quantity's decimals win)                                | Android writes zero values instead of omitting fields                                                                                                       | `parseHyperliquidPerpTrade`, `parseTokenSwap`, `parseSwapAsset` |

Rule for future differences: read both forms, write what both apps can read, and add the shim to this table.

### 5. The legacy `lpt1` scheme

The earlier Orb comment scheme (`lpt1`, a transposition of `ltp1`) stays readable: a prediction-event tab queries the LTP-1 event entity tag `oneOf` the legacy `lpt1/item/<slug>` tag (`ltp1PolymarketEventQueryFilter`), or the legacy `all` query when the event has no canonical id. Prediction-event Takes dual-write the legacy tags and position attributes for iOS/Orb when the legacy set can be built: the slug is at most 40 characters and the combined set fits 20 tags, dropping the legacy position block first and then the whole legacy block; otherwise the Take is LTP-1 alone (`buildPolymarketEventTakePayload` in `takes/takePayloads.ts`, #12424). A slug too long for a legacy item tag also drops the legacy half of the query (#12424).

Exit criteria (proposed, needs product/mobile confirmation): stop dual-writing once iOS and Orb read LTP-1; stop reading legacy tags once no surface needs comments published before LTP-1.

### 6. Author position badge

The badge shows what the author holds now, looked up at view time: Lens account → the author's Firefly embedded (Privy) wallet through `/v2/wallet/profileinfo/list` (`apps/web/src/batches/getTakeAuthorWallets.ts`, batched 50 per request) → Polymarket open positions in the event (via the proxy wallet, batched; positions one request per author and event), Hyperliquid `clearinghouseState` (one request per author and dex, cached), or the wallet's token balances (batched per chain) (`apps/web/src/services/getTakeLiveBadge.ts`). Formats (`takes/takeBadges.ts`, `TakePositionPill.tsx`, `TakePolymarketBadge.tsx`): prediction `{Outcome} - $value` for the largest position, perps `{leverage}x Long|Short - $value`, token `$value` when priced at $1 or more and otherwise `{amount} {SYMBOL}`; dollars are whole from $1, cents below, `<$0.01` for dust. Polymarket positions worth $0.01 or less and token snapshots below $0.01 are ignored (#12424). There is no PnL% because no data source for it exists. Swap Takes have no badge.

### 7. Token page assets

`resolveLtp1TokenPageAssets` (`ltp1/assets.ts`) maps a token page to LTP-1 assets. With the `?chainId=&address=` switcher params the page is that one `platform_info` entry. Without them, every resolvable entry is listed and one is the publishing asset: a native entry first (empty or placeholder address with the chain's native symbol and decimals; the default chain's, then Ethereum's, then the first), else the Ethereum mainnet entry, else the default chain's, else the first. A coin without `platform_info` falls back to the spec's native registry. A page that resolves nothing hides its Takes tab. A multi-chain page queries by the coin's symbol labels plus the publishing asset's digest tags (`ltp1TokenSymbolQueryFilter`) and keeps only Takes whose context names one of its asset ids (`isTakeAboutTokenAssets`). Known weakness: a chain where the contract's symbol differs from the coin's is not found by the label query, so its Takes appear only if they also carry the publishing asset's digest.

### 8. Vocabulary

Target terms (defined in `CONTEXT.md`): **Take**, **Take reply**, **legacy comment** (an `lpt1` post, or another app's tagged post on a detail tab), **Takes surface** (a page tab listing Takes about one target), **LTP-1**, **`lpt1`**, **`firefly.position`**. The code carried three generations of names; the renames below are done (follow-up 1). Where the final name differs from the planned target, the reason is in the last column.

| Old name                                                                                              | Final name                                                                                  | Note                                                                                                                    |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `OrbCommentsSection` (`components/Posts/`)                                                            | `TakesSurface` (`components/Takes/`)                                                        |                                                                                                                         |
| `OrbReplies` (`components/Posts/`)                                                                    | `TakeReplies` (`components/Takes/`)                                                         | also lists the replies under a legacy comment                                                                           |
| `OrbCommentCell`                                                                                      | `PlainCommentCell` (`components/Posts/`)                                                    | planned `LegacyCommentCell`, but it also renders every reply, Take replies included, so it is named for what it renders |
| `OrbTimelineCell`, `OrbPostBodyFooter`                                                                | `LegacyCommentTimelineCell`, `LegacyCommentBodyFooter` (`components/Posts/`)                | stay in `Posts/`: the channel timeline, post detail page and comment list use them outside Takes                        |
| `openCommentCompose`, `openOrbCommentCompose` (`controllers/openOrbCommentCompose.ts`)                | `openTakeCompose`, `openPolymarketEventTakeCompose` (`controllers/openTakeCompose.ts`)      | the generic opener and the Polymarket-event wrapper                                                                     |
| `getLensPostsByLpt1Tags`                                                                              | `getLensTakesByTags`                                                                        |                                                                                                                         |
| `OrbCommentMetadataPayload`; compose carriers `lpt1Tags` / `lpt1Attributes`                           | `TakeMetadataPayload`; `takeTags` / `takeAttributes`                                        | drafts store version 2 reads the old names from saved drafts (`migrateComposeDraftPost`)                                |
| query-key prefix `['posts', Source.Lens, 'orb-comments']` and ad-hoc Takes keys                       | `takeQueryKeys` (`helpers/takeQueryKeys.ts`); prefix `['posts', Source.Lens, 'takes']`      | the query cache is not persisted, so the values changed too                                                             |
| `FEATURE_FLAGS.comments`; `BetsEventInfoTab.Comments`, `TokenCategory.Comments`, perps tab `comments` | `FEATURE_FLAGS.takes`; `BetsEventInfoTab.Takes`, `TokenCategory.Takes`, `PERPS_TAKES_TAB`   | names only                                                                                                              |
| `PredictionEventComments`, `PerpsComments`, token `categories/Comments.tsx`, `useOrbReplyPosition`    | `PredictionEventTakes`, `PerpsTakes`, `categories/Takes.tsx`, `usePredictionReplyPosition`  | beyond the plan                                                                                                         |
| `buildLtp1PerpsCommentPayload`, `buildLtp1TokenCommentPayload`, `buildPolymarketEventCommentPayload`  | `buildLtp1PerpsTakePayload`, `buildLtp1TokenTakePayload`, `buildPolymarketEventTakePayload` | beyond the plan                                                                                                         |
| "is a Take compose" inferred from `useFireflyLensAccount`                                             | `composeKind: 'take' \| 'take-reply'`, set by the Take openers and read by `isTakeCompose`  | `useFireflyLensAccount` still decides who publishes                                                                     |

URLs and the env var keep their values for compatibility: `?category=comments` (token), `?accountTab=comments` (perps), the prediction tab value `comments`, and `NEXT_PUBLIC_TRADING_COMMENTS`. The legacy scheme keeps its names (`helpers/lpt1.ts`, `buildOrbComposePayload`, `lpt1_*` keys, `lpt1/*` tags), and so do the Orb app's own features (Orb login, clubs, polls, chat).

## Considered Options

- **A backend Takes index.** Not available; the decision is to ship on Lens queries and ask for one (see Consequences).
- **Write only what the spec says.** Rejected: Android reads only the typed perps object, decodes leverage as an integer and queries raw entity tags and its own slugs, so spec-only posts would be missing or dropped on Android.
- **Show the publish-time snapshot as the badge.** Rejected: it is author-written and stale; it is kept only as a stand-in while the live lookup is pending or failed.
- **Use Android's 9000 account-score floor on For you.** Rejected: it leaves the feed empty (§2).

## Consequences

- Every list costs one Lens query per page plus client-side filtering, and Following tops out at 50 authors; a filtered tab can show "Load more" with few or no visible Takes.
- Web carries the shims in §4 until Android and the spec converge, and the dual-write in §5 until its exit criteria are met.
- A spoofed post from another app that claims the Firefly app address, or a Firefly-app post with a false context, renders as a Take; the rules in §3 limit what it can make the reader see or trade.
- Planned follow-ups, in order:
    1. Done: mechanical renames per §8, the `takeQueryKeys` factory, and an explicit compose kind (`composeKind`; "is a Take compose" was inferred from `useFireflyLensAccount`, which ADR 0003 intends as a general identity).
    2. Done: the protocol layer moved to `helpers/ltp1/` (`protocol`, `contexts` (reader), `assets`, `producers/`, `queries`, `interop`), which imports nothing Take-specific; Firefly's Take logic (Take detection and view models, activity adapters, badges, filters, `firefly.position`, the Take compose payloads) moved to `helpers/takes/`. Tag digests are synchronous (viem's `sha256`), so the Takes surfaces no longer wait on a digest query.
    3. One list fetcher, hook and component for all Takes surfaces (today two, with different page sizes and trust rules).
    4. One badge path (today the live badge and the per-family snapshot badges).
    5. One Take-presentation abstraction instead of flags threaded through `SinglePost` / `PostHeader`.
    6. e2e specs that fail instead of skipping when Takes are off; no CI workflow runs the hermetic suite today.
    7. Verify a quoted trade against its source by transaction id before presenting it as a trade (the backend has detail endpoints for perps and swaps, none for prediction trades), or label unverified trades as such.
- Asks for backend and protocol owners: an indexed Takes endpoint by target and by author set, or at least batched position lookups; and a fix for `fireflyLens` missing from the profile response for some users who publish Takes (`FireflyTakes` falls back to the owner's own session, so visitors see "No Takes yet").
