import { Source } from '@dimensiondev/enums';

/** Fullest GFM surface: heading, table, ordered + unordered list, blockquote, fenced code, link, autolink. */
export const SNAPSHOT_BODY = `# FIP-42: Fund the next grants season

## Summary

This proposal allocates **3,000,000 OP**. Discussion under the #grants tag, or ping
vitalik.twitter. Full write-up: https://gov.optimism.io/t/season-6

| Track | Allocation |
| :--- | ---: |
| Builders | 1,400,000 OP |
| Public goods | 700,000 OP |

Milestones:

1. Council ratification
2. Application window

- Unspent funds return to the treasury
- Reports every 5,000 rows

> Quorum is 30% of votable OP.

\`\`\`solidity
function execute() external {}
\`\`\`
`;

/** Plaintext Farcaster post — NOT markdown. Has @mentions, $cashtag, #hashtag, URL, /channel, hard breaks. */
export const FARCASTER_POST = `gm @dwr.eth and @v — shipping today
$OP is up. see /founders and #onchain
notes: *not italic* and 1. not a list
link: https://warpcast.com/~/channel/founders`;

/** The mentions Farcaster's API would return for FARCASTER_POST. */
export const FARCASTER_KNOWN_MENTIONS = [
    { handle: 'dwr.eth', profileId: '3', source: Source.Farcaster },
    { handle: 'v', profileId: '2', source: Source.Farcaster },
];

/** Mirror-style escaped strong. */
export const MIRROR_BODY = String.raw`\*\*Why we rebuilt the indexer\*\*

The old pipeline fanned everything through one queue.`;
