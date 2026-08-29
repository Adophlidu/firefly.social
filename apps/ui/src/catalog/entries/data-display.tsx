import { ActivityStatus, DefiUnitedTier, RestrictionType, SnapshotState } from '@dimensiondev/enums';
import { ActivityCellAction } from '@dimensiondev/ui/ActivityCellAction';
import { ActivityCellActionTag } from '@dimensiondev/ui/ActivityCellActionTag';
import { ActivityStatusTag } from '@dimensiondev/ui/ActivityStatus';
import { AsideTitle } from '@dimensiondev/ui/AsideTitle';
import { Code } from '@dimensiondev/ui/Code';
import { CoverContainer } from '@dimensiondev/ui/CoverContainer';
import { DefiUnitedBadge } from '@dimensiondev/ui/DefiUnitedBadge';
import { EnsName } from '@dimensiondev/ui/EnsName';
import { MadeWithAITag } from '@dimensiondev/ui/MadeWithAITag';
import { PlainParagraph, VoidLineBreak } from '@dimensiondev/ui/MarkupOverrides';
import { ReasoningRow } from '@dimensiondev/ui/ReasoningRow';
import { ReplyRestrictionText } from '@dimensiondev/ui/ReplyRestrictionText';
import { Section } from '@dimensiondev/ui/Section';
import { ShrankPrice } from '@dimensiondev/ui/ShrankPrice';
import { SnapshotStatus } from '@dimensiondev/ui/SnapshotStatus';
import { Time } from '@dimensiondev/ui/Time';

import type { CatalogCategory } from '#/catalog/types.js';
import { CodeBlockDemo } from '#/components/catalog/data-display/CodeBlockDemo.js';
import { StickerMessageDemo } from '#/components/catalog/data-display/StickerMessageDemo.js';
import { VerifyIcon } from '#/components/catalog/shared/real-icons.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const dataDisplayCategory: CatalogCategory = {
    slug: 'data-display',
    label: 'Data Display',
    description: 'Generic primitives for showing values, badges, tags, and rich content.',
    entries: [
        {
            slug: 'token-value',
            title: 'Token Value',
            referenceOnly: true,
            description:
                'Style reference only — TokenValue is out of scope for @dimensiondev/ui (real Image/CDN/hook coupling, see #9745). strong.text-2xl.font-bold amount, TokenIcon, and a text-gray-500 USD estimate.',
            examples: [
                {
                    render: (
                        <div className="flex flex-col items-center gap-1">
                            <div className="flex items-center gap-1">
                                <strong className="text-2xl font-bold">120.5</strong>
                                <span className="bg-secondary/30 size-6 rounded-full" aria-hidden />
                            </div>
                            <div className="text-sm text-gray-500">≈ $240.32</div>
                        </div>
                    ),
                    usage: `<div className="flex items-center gap-1">
  <strong className="text-2xl font-bold">120.5</strong>
  <TokenIcon className="size-6" />
</div>
<div className="text-sm text-gray-500">≈ $240.32</div>`,
                },
            ],
        },
        {
            slug: 'shrank-price',
            title: 'Shrank Price',
            description:
                'Live @dimensiondev/ui/ShrankPrice — renders a {n}-marked leading-zero count (e.g. "0.0{4}1234") with the count subscripted, for very small token prices. Passes through plain strings unchanged.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="shrunk">
                                <span className="text-2xl font-bold">
                                    $<ShrankPrice shrank="0.0{4}1234" />
                                </span>
                            </Swatch>
                            <Swatch label="plain (no {n} marker)">
                                <span className="text-2xl font-bold">
                                    $<ShrankPrice shrank="120.5" />
                                </span>
                            </Swatch>
                        </>
                    ),
                    usage: `import { ShrankPrice } from '@dimensiondev/ui/ShrankPrice';

<ShrankPrice shrank="0.0{4}1234" />
<ShrankPrice shrank="120.5" />`,
                },
            ],
        },
        {
            slug: 'code',
            title: 'Code',
            description: 'Live @dimensiondev/ui/Code component.',
            examples: [
                {
                    render: <Code>0x1a2b...9f3d</Code>,
                    usage: `import { Code } from '@dimensiondev/ui/Code';

<Code>0x1a2b...9f3d</Code>`,
                },
            ],
        },
        {
            slug: 'profile-verify-badge',
            title: 'Profile Verify Badge',
            referenceOnly: true,
            description:
                'Style reference only — ProfileVerifyBadge is out of scope for @dimensiondev/ui (Link + Image + data-fetching hook coupling, see #9745). verify.svg, colored per platform (text-[#FB3E5D] Lens / text-[#855DCD] Farcaster / text-twitterVerified).',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="Lens">
                                <VerifyIcon className="size-4 text-[#FB3E5D]" />
                            </Swatch>
                            <Swatch label="Farcaster">
                                <VerifyIcon className="size-4 text-[#855DCD]" />
                            </Swatch>
                            <Swatch label="Twitter / X">
                                <VerifyIcon className="size-4 text-twitterVerified" />
                            </Swatch>
                        </>
                    ),
                    usage: `<VerifyIcon className="size-4 text-[#FB3E5D]" /> {/* Lens */}
<VerifyIcon className="size-4 text-[#855DCD]" /> {/* Farcaster */}
<VerifyIcon className="size-4 text-twitterVerified" /> {/* Twitter / X */}`,
                },
            ],
        },
        {
            slug: 'defiunited-badge',
            title: 'DeFiUnited Badge',
            description:
                'Live @dimensiondev/ui/DefiUnitedBadge — bronze/silver/gold badge with a lingui-translated tooltip, shown next to a profile. Hover to see the tooltip. symbol/amount are optional; without them the tooltip falls back to "DeFiUnited Supporter".',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="bronze">
                                <DefiUnitedBadge tier={DefiUnitedTier.Bronze} />
                            </Swatch>
                            <Swatch label="silver">
                                <DefiUnitedBadge tier={DefiUnitedTier.Silver} />
                            </Swatch>
                            <Swatch label="gold">
                                <DefiUnitedBadge tier={DefiUnitedTier.Gold} symbol="ETH" amount="120" />
                            </Swatch>
                        </>
                    ),
                    usage: `import { DefiUnitedBadge } from '@dimensiondev/ui/DefiUnitedBadge';

<DefiUnitedBadge tier={DefiUnitedTier.Gold} symbol="ETH" amount="120" />`,
                },
            ],
        },
        {
            slug: 'time',
            title: 'Time',
            description:
                'Live @dimensiondev/ui/Time — wraps a native <time> element, normalizing dateTime to an ISO string (falls back to String(dateTime) if invalid).',
            examples: [
                {
                    render: <Time dateTime="2026-03-01T12:00:00Z">Mar 1, 2026</Time>,
                    usage: `import { Time } from '@dimensiondev/ui/Time';

<Time dateTime="2026-03-01T12:00:00Z">Mar 1, 2026</Time>`,
                },
            ],
        },
        {
            slug: 'section',
            title: 'Section',
            description:
                'Live @dimensiondev/ui/Section — semantic <section> with an sr-only <h2> title by default (pass hiddenTitle={false} to show it).',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="hiddenTitle (default)">
                                <Section title="Advertisement" className="rounded-2xl border border-line bg-bg p-4">
                                    Advertisement content goes here.
                                </Section>
                            </Swatch>
                            <Swatch label="hiddenTitle={false}">
                                <Section
                                    title="Suggested Follows"
                                    hiddenTitle={false}
                                    className="rounded-2xl border border-line bg-bg p-4"
                                >
                                    List content goes here.
                                </Section>
                            </Swatch>
                        </>
                    ),
                    usage: `import { Section } from '@dimensiondev/ui/Section';

<Section title="Advertisement">
  <Advertisement />
</Section>
<Section title="Suggested Follows" hiddenTitle={false}>
  <SuggestedFollows />
</Section>`,
                },
            ],
        },
        {
            slug: 'aside-title',
            title: 'Aside Title',
            description:
                'Live @dimensiondev/ui/AsideTitle — a sidebar heading row (caption + optional more slot), used above suggested follows, suggested channels, and token lists.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="title only" className="w-full max-w-sm">
                                <AsideTitle caption="You might like" className="w-full" />
                            </Swatch>
                            <Swatch label="with more" className="w-full max-w-sm">
                                <AsideTitle
                                    caption="Bookmarked Token"
                                    more={
                                        <button type="button" className="text-medium text-highlight">
                                            See more
                                        </button>
                                    }
                                    className="w-full"
                                />
                            </Swatch>
                        </>
                    ),
                    usage: `import { AsideTitle } from '@dimensiondev/ui/AsideTitle';

<AsideTitle caption="You might like" />
<AsideTitle
  caption="Bookmarked Token"
  more={<Link href="/bookmarks/tokens">See more</Link>}
/>`,
                },
            ],
        },
        {
            slug: 'cover-container',
            title: 'Cover Container',
            description:
                'Live @dimensiondev/ui/CoverContainer — fixed 1200×840 layout shell with a bottom gradient overlay, used as the base for generated Red Packet cover images.',
            examples: [
                {
                    render: (
                        <div
                            className="w-full max-w-md overflow-hidden rounded-lg border border-line"
                            style={{ aspectRatio: '1200/840' }}
                        >
                            <div
                                style={{
                                    transform: 'scale(0.33)',
                                    transformOrigin: 'top left',
                                    width: 1200,
                                    height: 840,
                                }}
                            >
                                <CoverContainer>
                                    <span className="text-white">Red Packet content goes here</span>
                                </CoverContainer>
                            </div>
                        </div>
                    ),
                    usage: `import { CoverContainer } from '@dimensiondev/ui/CoverContainer';

<CoverContainer>
  <AuthorText />
  <MessageText />
</CoverContainer>`,
                },
            ],
        },
        {
            slug: 'ens-name',
            title: 'ENS Name',
            description:
                'Live @dimensiondev/ui/EnsName — truncates a long ENS label to 15 chars with an ellipsis, keeping the .eth (or other) suffix always visible.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="short">
                                <EnsName ens="vitalik.eth" />
                            </Swatch>
                            <Swatch label="long (truncated)">
                                <EnsName ens="areallyreallylongensname.eth" className="max-w-[160px]" />
                            </Swatch>
                        </>
                    ),
                    usage: `import { EnsName } from '@dimensiondev/ui/EnsName';

<EnsName ens="vitalik.eth" />`,
                },
            ],
        },
        {
            slug: 'activity-cell-action',
            title: 'Activity Cell Action',
            description:
                'Live @dimensiondev/ui/ActivityCellAction and ActivityCellActionTag — a row + bordered pill used in activity-feed rows (votes, article revisions, prediction buys/sells). icon is a required ReactElement, cloned with width/height 12.',
            examples: [
                {
                    render: (
                        <ActivityCellAction>
                            <ActivityCellActionTag icon={<VerifyIcon />}>Voted</ActivityCellActionTag>
                        </ActivityCellAction>
                    ),
                    usage: `import { ActivityCellAction } from '@dimensiondev/ui/ActivityCellAction';
import { ActivityCellActionTag } from '@dimensiondev/ui/ActivityCellActionTag';

<ActivityCellAction>
  <ActivityCellActionTag icon={<VoteIcon />}>Voted</ActivityCellActionTag>
</ActivityCellAction>`,
                },
            ],
        },
        {
            slug: 'markup-overrides',
            title: 'Markup Overrides',
            description:
                'Live @dimensiondev/ui/MarkupOverrides — react-markdown component overrides used when rendering profile/channel bios and post content.',
            examples: [
                {
                    label: 'PlainParagraph',
                    description: "Unwraps react-markdown's <p> down to its children, avoiding nested-block warnings.",
                    render: <PlainParagraph>Just the text, no paragraph wrapper.</PlainParagraph>,
                    usage: `import { PlainParagraph } from '@dimensiondev/ui/MarkupOverrides';
import ReactMarkdown from 'react-markdown';

<ReactMarkdown components={{ p: PlainParagraph }}>{bio}</ReactMarkdown>`,
                },
                {
                    label: 'VoidLineBreak',
                    description: 'Drops <br> entirely — renders nothing.',
                    render: (
                        <>
                            <span className="text-third">before</span>
                            <VoidLineBreak />
                            <span className="text-third">after</span>
                        </>
                    ),
                    usage: `import { VoidLineBreak } from '@dimensiondev/ui/MarkupOverrides';
import ReactMarkdown from 'react-markdown';

<ReactMarkdown components={{ br: VoidLineBreak }}>{bio}</ReactMarkdown>`,
                },
            ],
        },
        {
            slug: 'reply-restriction-text',
            title: 'Reply Restriction Text',
            description:
                'Live @dimensiondev/ui/ReplyRestrictionText — translated description of who can reply to a post, per RestrictionType enum value.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="everyone">
                                <ReplyRestrictionText type={RestrictionType.Everyone} />
                            </Swatch>
                            <Swatch label="following">
                                <ReplyRestrictionText type={RestrictionType.OnlyPeopleYouFollow} />
                            </Swatch>
                            <Swatch label="mentioned">
                                <ReplyRestrictionText type={RestrictionType.MentionedProfiles} />
                            </Swatch>
                        </>
                    ),
                    usage: `import { ReplyRestrictionText } from '@dimensiondev/ui/ReplyRestrictionText';

<ReplyRestrictionText type={RestrictionType.Everyone} />`,
                },
            ],
        },
        {
            slug: 'activity-status',
            title: 'Activity Status',
            description:
                'Live @dimensiondev/ui/ActivityStatus (ActivityStatusTag) — status pill for events/activities, styled per ActivityStatus enum value, with the label built in via <Trans>.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="ended">
                                <ActivityStatusTag status={ActivityStatus.Ended} />
                            </Swatch>
                            <Swatch label="active">
                                <ActivityStatusTag status={ActivityStatus.Active} />
                            </Swatch>
                            <Swatch label="upcoming">
                                <ActivityStatusTag status={ActivityStatus.Upcoming} />
                            </Swatch>
                        </>
                    ),
                    usage: `import { ActivityStatusTag } from '@dimensiondev/ui/ActivityStatus';

<ActivityStatusTag status={ActivityStatus.Active} />`,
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
        {
            slug: 'made-with-ai-tag',
            title: 'Made With AI Tag',
            description: 'Live @dimensiondev/ui/MadeWithAITag — pill shown under AI-generated post content.',
            examples: [
                {
                    render: <MadeWithAITag />,
                    usage: `import { MadeWithAITag } from '@dimensiondev/ui/MadeWithAITag';

<MadeWithAITag />`,
                },
            ],
        },
        {
            slug: 'sticker-message',
            title: 'Sticker Message',
            description:
                'Live @dimensiondev/ui/StickerMessage — a DM sticker bubble; falls back to a metadata resource URL on load error, then an "Unsupported message" placeholder if that also fails. Demo shows a working sticker next to a same-origin 404 URL that surfaces the unsupported-message fallback.',
            examples: [
                {
                    render: <StickerMessageDemo />,
                    usage: `import { StickerMessage } from '@dimensiondev/ui/StickerMessage';

<StickerMessage
  url={item.url}
  fallbackUrl={item.fallbackUrl}
  onPreview={(url) => openPreviewMediaModal(url)}
/>`,
                },
            ],
        },
        {
            slug: 'reasoning-row',
            title: 'Reasoning Row',
            description:
                'Live @dimensiondev/ui/ReasoningRow — expandable one-line reasoning disclosure. While running, the summary tracks the latest line and auto-scrolls to the tail; when idle it shows the first line.',
            examples: [
                {
                    label: 'idle',
                    render: (
                        <div className="w-full max-w-lg">
                            <ReasoningRow
                                text={'Considering the request.\nChecking the relevant files.'}
                                running={false}
                                runningLabel="Thinking…"
                                idleLabel="Thought"
                            />
                        </div>
                    ),
                    usage: `import { ReasoningRow } from '@dimensiondev/ui/ReasoningRow';

<ReasoningRow
  text={text}
  running={false}
  runningLabel="Thinking…"
  idleLabel="Thought"
/>`,
                },
                {
                    label: 'running',
                    render: (
                        <div className="w-full max-w-lg">
                            <ReasoningRow
                                text={'Considering the request.\nChecking the relevant files.'}
                                running
                                runningLabel="Thinking…"
                                idleLabel="Thought"
                            />
                        </div>
                    ),
                    usage: `import { ReasoningRow } from '@dimensiondev/ui/ReasoningRow';

<ReasoningRow
  text={text}
  running
  runningLabel="Thinking…"
  idleLabel="Thought"
/>`,
                },
            ],
        },
        {
            slug: 'code-block',
            title: 'Code Block',
            description:
                'Live @dimensiondev/ui/CodeBlock — fenced markdown code with a sticky language banner, code-bracket icon, and copy button. Hover the copy icon for the tooltip.',
            examples: [
                {
                    render: <CodeBlockDemo />,
                    usage: `import { CodeBlock } from '@dimensiondev/ui/CodeBlock';

<CodeBlock
  code={source}
  lang="ts"
  copyLabel="Copy"
  copiedLabel="Copied"
>
  <code>{source}</code>
</CodeBlock>`,
                },
            ],
        },
    ],
};
