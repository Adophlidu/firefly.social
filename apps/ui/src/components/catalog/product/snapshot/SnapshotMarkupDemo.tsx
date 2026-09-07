'use client';

import { SnapshotMarkup } from '@dimensiondev/ui/SnapshotMarkup';
import { memo } from 'react';

const PROPOSAL_BODY = `## Summary

This proposal allocates **3,000,000 OP** to fund the next season of community grants,
distributed by the Grants Council across three tracks.

| Track | Allocation | Owner |
| :--- | ---: | :--- |
| Builders | 1,400,000 OP | Grants Council |
| Growth experiments | 900,000 OP | Growth Sub-committee |
| Public goods | 700,000 OP | Public Goods WG |

### Rationale

The previous season deployed capital efficiently and onboarded 40+ teams. Full write-up at
https://gov.optimism.io/t/season-6-grants-retro and discussion under the #grants tag.

- Council ratification in week 1
- Application window in weeks 2–5
- First disbursements in week 7

> Unspent funds return to the treasury at season end.

Contact \`@grants-council\` or vitalik.twitter for questions.`;

const FALLBACK_BODY = `The proposal body could not be loaded from Snapshot.

Try refreshing, or view it directly on https://snapshot.org.`;

export const SnapshotMarkupProposalDemo = memo(function SnapshotMarkupProposalDemo() {
    return (
        <div className="w-full max-w-[510px]">
            <SnapshotMarkup className="no-scrollbar overflow-auto text-sm leading-[18px] text-secondary">
                {PROPOSAL_BODY}
            </SnapshotMarkup>
        </div>
    );
});

export const SnapshotMarkupFallbackDemo = memo(function SnapshotMarkupFallbackDemo() {
    return (
        <div className="w-full max-w-[510px]">
            <SnapshotMarkup className="no-scrollbar overflow-auto text-sm leading-[18px] text-secondary">
                {FALLBACK_BODY}
            </SnapshotMarkup>
        </div>
    );
});
