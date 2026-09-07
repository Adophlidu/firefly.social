/** Full GFM — the shape a Snapshot proposal body takes. */
export const SNAPSHOT_SAMPLE = `# FIP-42: Fund the next grants season

## Summary

This proposal allocates **3,000,000 OP** to community grants. Discussion under the
#grants tag, or ping vitalik.twitter. Full write-up: https://gov.optimism.io/t/season-6

| Track | Allocation |
| :--- | ---: |
| Builders | 1,400,000 OP |
| Public goods | 700,000 OP |

Milestones:

1. Council ratification
2. Application window (weeks 2–5)
3. First disbursements

- Unspent funds return to the treasury
- Reports every 5,000 rows

> Quorum is 30% of votable OP.

\`\`\`solidity
function execute() external {
    treasury.transfer(council, 3_000_000e18);
}
\`\`\``;

/** The same body, article style — the keep-list drops tables and fenced code. */
export const ARTICLE_SAMPLE = `**Why we rebuilt the indexer**

The old pipeline fanned every backfill through a single queue, so a slow source
stalled the rest. The rewrite gives each source its own lane and a shared
back-pressure budget.

## What changed

- Per-source lanes with independent retry
- A shared budget so no lane can starve the others

Full write-up and benchmarks: https://example.com/blog/indexer-rewrite. Questions?
reach hello@example.com.`;

/** Plaintext Farcaster post — NOT markdown. Entities only. */
export const POST_SAMPLE = `gm @dwr.eth and @v — shipping the new feed today
$OP is up. thoughts in /founders and #onchain
more soon: t.co/x9r2`;

/** Mentions the Farcaster API returns for POST_SAMPLE. */
export const POST_KNOWN_MENTIONS = [
    { handle: 'dwr.eth', profileId: '3', fullHandle: 'dwr.eth' },
    { handle: 'v', profileId: '2', fullHandle: 'v' },
];

/** Link facet the API returns for POST_SAMPLE — resolves the t.co short link. */
export const POST_KNOWN_LINKS = [{ raw: 't.co/x9r2', href: 'https://warpcast.com/dwr.eth/0xabc123' }];
