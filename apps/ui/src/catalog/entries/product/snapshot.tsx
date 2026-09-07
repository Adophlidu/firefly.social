import '@dimensiondev/ui/SnapshotMarkup.css';

import { SnapshotState } from '@dimensiondev/enums';
import { SnapshotStatus } from '@dimensiondev/ui/SnapshotStatus';

import type { CatalogCategory } from '#/catalog/types.js';
import {
    SnapshotCardActiveDemo,
    SnapshotCardClosedDemo,
    SnapshotCardNotFoundDemo,
    SnapshotVoteRowDemo,
} from '#/components/catalog/product/snapshot/SnapshotCardDemo.js';
import {
    SnapshotApprovalChoicesDemo,
    SnapshotQuadraticChoicesDemo,
    SnapshotRankChoicesDemo,
    SnapshotSingleChoicesDemo,
} from '#/components/catalog/product/snapshot/SnapshotChoicesDemo.js';
import {
    SnapshotMarkupFallbackDemo,
    SnapshotMarkupProposalDemo,
} from '#/components/catalog/product/snapshot/SnapshotMarkupDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const snapshotCategory: CatalogCategory = {
    slug: 'snapshot',
    section: 'product',
    label: 'Snapshot',
    description: 'Snapshot governance widgets — the full proposal card, voting-choice pickers, and status pills.',
    entries: [
        {
            slug: 'snapshot-card',
            title: 'Snapshot Card',
            description:
                'Live @dimensiondev/ui/SnapshotCard — the full proposal card shell: status pill, clamped title, a space/author row, and a Proposal / Votes tab group. Slots for the space header, markdown body, results panel, and the wallet-backed vote panel; apps/web wires the real proposal, ENS, markdown, and voting in components/Snapshot/SnapshotBody.tsx.',
            examples: [
                {
                    label: 'active',
                    description:
                        'Open proposal — the vote panel (SnapshotSingleChoices + submit) shows below the tabs. Switch to the Votes tab for the live SnapshotResults bars.',
                    render: <SnapshotCardActiveDemo />,
                    usage: `import { SnapshotCard } from '@dimensiondev/ui/SnapshotCard';
import { SnapshotResults } from '@dimensiondev/ui/SnapshotResults';

<SnapshotCard
  status={state}
  title={snapshot.title}
  clampHeightFallback={IS_SAFARI && IS_APPLE}
  spaceHeader={<SnapshotSpaceHeader snapshot={snapshot} />}
  proposalBody={<SnapshotMarkup>{snapshot.body}</SnapshotMarkup>}
  results={<SnapshotResults status={state} choices={choices} scores={scores} symbol={symbol} scoreTotal={scores_total} id={snapshot.id} votes={votes} />}
  votePanel={<SignedIn><SnapshotVote snapshot={snapshot} /></SignedIn>}
/>`,
                },
                {
                    label: 'closed',
                    description:
                        'Passed proposal rendered read-only — no votePanel, and the Votes tab shows final Results.',
                    render: <SnapshotCardClosedDemo />,
                    usage: `<SnapshotCard
  status={SnapshotState.Passed}
  title={snapshot.title}
  spaceHeader={<SnapshotSpaceHeader snapshot={snapshot} />}
  proposalBody={<SnapshotMarkup>{snapshot.body}</SnapshotMarkup>}
  results={<SnapshotResults status={SnapshotState.Closed} /* … */ />}
/>`,
                },
                {
                    label: 'not found',
                    description:
                        'Fallback when the proposal failed to resolve — a custom statusSlot pill, no spaceHeader, no results. Backs components/Snapshot/SnapshotFallbackContent.tsx.',
                    render: <SnapshotCardNotFoundDemo />,
                    usage: `<SnapshotCard
  statusSlot={<NotFoundPill />}
  title={fallback.title}
  proposalBody={<SnapshotMarkup>{fallback.body}</SnapshotMarkup>}
/>`,
                },
            ],
        },
        {
            slug: 'snapshot-markup',
            title: 'Snapshot Markup',
            description:
                'Live @dimensiondev/ui/SnapshotMarkup — the markdown renderer for a proposal body. GitHub Flavored Markdown plus single-newline line breaks, mention / $symbol / #hashtag / URL linkification, dStorage-gateway image rewriting, and a horizontally scrollable table wrapper. Fills the proposalBody slot of SnapshotCard in components/Snapshot/SnapshotBody.tsx.',
            examples: [
                {
                    label: 'proposal body',
                    description:
                        'Headings, a GFM table, a list, a blockquote, an autolinked URL, and inline code — the shapes a Snapshot proposal actually uses.',
                    render: <SnapshotMarkupProposalDemo />,
                    usage: `import { SnapshotMarkup } from '@dimensiondev/ui/SnapshotMarkup';

<SnapshotMarkup className="no-scrollbar overflow-auto text-sm leading-[18px] text-secondary">
  {snapshot.body}
</SnapshotMarkup>`,
                },
                {
                    label: 'fallback body',
                    description: 'Plain text with a bare URL — what renders when the proposal body failed to resolve.',
                    render: <SnapshotMarkupFallbackDemo />,
                    usage: `<SnapshotMarkup>{fallback.body}</SnapshotMarkup>`,
                },
            ],
        },
        {
            slug: 'snapshot-choices',
            title: 'Snapshot Choices',
            description:
                "Live @dimensiondev/ui/Snapshot{Single,Approval,Quadratic,Rank}Choices — voting-choice pickers for Snapshot proposals, always rendered on a white card regardless of theme (matches Snapshot's own branding). Click / drag to interact.",
            examples: [
                {
                    label: 'Single',
                    render: <SnapshotSingleChoicesDemo />,
                    usage: `import { SnapshotSingleChoices } from '@dimensiondev/ui/SnapshotSingleChoices';

<SnapshotSingleChoices choices={choices} value={value} onChange={setValue} />`,
                },
                {
                    label: 'Approval',
                    description: 'Multi-select.',
                    render: <SnapshotApprovalChoicesDemo />,
                    usage: `import { SnapshotApprovalChoices } from '@dimensiondev/ui/SnapshotApprovalChoices';

<SnapshotApprovalChoices choices={choices} value={values} onChange={setValues} />`,
                },
                {
                    label: 'Quadratic',
                    render: <SnapshotQuadraticChoicesDemo />,
                    usage: `import { SnapshotQuadraticChoices } from '@dimensiondev/ui/SnapshotQuadraticChoices';

<SnapshotQuadraticChoices choices={choices} value={quantities} onChange={setQuantities} />`,
                },
                {
                    label: 'Ranked',
                    description: 'Drag to reorder — uses framer-motion.',
                    render: <SnapshotRankChoicesDemo />,
                    usage: `import { SnapshotRankChoices } from '@dimensiondev/ui/SnapshotRankChoices';

<SnapshotRankChoices choices={choices} value={order} onChange={setOrder} />`,
                },
            ],
        },
        {
            slug: 'snapshot-vote-row',
            title: 'Snapshot Vote Row',
            description:
                "Live @dimensiondev/ui/SnapshotVoteRow — one row of a proposal's voter list: voter · choice · voting power. The voter cell is a slot (apps/web wires the profile link, avatar, and ENS); the choice and power labels are pre-formatted. Stacked by the virtualized list in components/Snapshot/SnapshotVotesList.tsx.",
            examples: [
                {
                    render: <SnapshotVoteRowDemo />,
                    usage: `import { SnapshotVoteRow } from '@dimensiondev/ui/SnapshotVoteRow';

<SnapshotVoteRow
  voter={<Link href={profileUrl}><Avatar … /><span>{ens ?? shortAddress}</span></Link>}
  choiceLabel={formatSnapshotChoice(vote.choice, type, choices)}
  vpLabel={vote.vp > 1 ? nFormatter(vote.vp) : humanize(vote.vp)}
  symbol={vote.proposal.symbol}
/>`,
                },
            ],
        },
        {
            slug: 'snapshot-status',
            title: 'Snapshot Status',
            description:
                'Live @dimensiondev/ui/SnapshotStatus — status pill for Snapshot proposals, styled per SnapshotState enum value, with the title built in via <Trans>.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="active">
                                <SnapshotStatus status={SnapshotState.Active} />
                            </Swatch>
                            <Swatch label="pending">
                                <SnapshotStatus status={SnapshotState.Pending} />
                            </Swatch>
                            <Swatch label="passed">
                                <SnapshotStatus status={SnapshotState.Passed} />
                            </Swatch>
                            <Swatch label="rejected">
                                <SnapshotStatus status={SnapshotState.Rejected} />
                            </Swatch>
                            <Swatch label="closed">
                                <SnapshotStatus status={SnapshotState.Closed} />
                            </Swatch>
                        </>
                    ),
                    usage: `import { SnapshotStatus } from '@dimensiondev/ui/SnapshotStatus';

<SnapshotStatus status={SnapshotState.Active} />`,
                },
            ],
        },
    ],
};
