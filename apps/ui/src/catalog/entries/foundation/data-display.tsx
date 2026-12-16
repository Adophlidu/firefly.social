import { ActivityStatus, DefiUnitedTier, RestrictionType, Source } from '@dimensiondev/enums';
import { VerifiedIcon } from '@dimensiondev/icons/VerifiedIcon';
import { ActivityCellAction } from '@dimensiondev/ui/ActivityCellAction';
import { ActivityCellActionTag } from '@dimensiondev/ui/ActivityCellActionTag';
import { ActivityStatusTag } from '@dimensiondev/ui/ActivityStatus';
import { AsideTitle } from '@dimensiondev/ui/AsideTitle';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { AvatarChristmasHat } from '@dimensiondev/ui/AvatarChristmasHat';
import { Badge } from '@dimensiondev/ui/Badge';
import { Code } from '@dimensiondev/ui/Code';
import { CountBadge } from '@dimensiondev/ui/CountBadge';
import { CoverContainer } from '@dimensiondev/ui/CoverContainer';
import { DefiUnitedBadge } from '@dimensiondev/ui/DefiUnitedBadge';
import { EnsName } from '@dimensiondev/ui/EnsName';
import { MadeWithAITag } from '@dimensiondev/ui/MadeWithAITag';
import { ProfileName } from '@dimensiondev/ui/ProfileName';
import { ReplyRestrictionText } from '@dimensiondev/ui/ReplyRestrictionText';
import { Section } from '@dimensiondev/ui/Section';
import { ShrankPrice } from '@dimensiondev/ui/ShrankPrice';
import { Time } from '@dimensiondev/ui/Time';

import type { CatalogCategory } from '#/catalog/types.js';
import { CodeBlockDemo } from '#/components/catalog/foundation/data-display/CodeBlockDemo.js';
import { StickerMessageDemo } from '#/components/catalog/foundation/data-display/StickerMessageDemo.js';
import { TimestampFormatterDemo } from '#/components/catalog/foundation/data-display/TimestampFormatterDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';
import { SwatchGrid } from '#/components/catalog/shared/SwatchGrid.js';

export const dataDisplayCategory: CatalogCategory = {
    slug: 'data-display',
    section: 'foundation',
    label: 'Data Display',
    description: 'Generic primitives for showing values, badges, tags, and rich content.',
    entries: [
        {
            slug: 'badge',
            title: 'Badge',
            description:
                'Live @dimensiondev/ui/Badge — a small non-interactive label: a status, a category, a leverage or a rank. Five tones, soft (default) or solid, md 20px or sm 14px. Rules: /ui/data-display/badge#guidelines.',
            examples: [
                {
                    label: 'Tones',
                    description:
                        'soft is the default; solid is for the rare label that has to stand out, such as an ended state.',
                    render: (
                        <SwatchGrid>
                            <Swatch label="neutral">
                                <Badge>Multichain</Badge>
                            </Swatch>
                            <Swatch label="highlight">
                                <Badge tone="highlight">Primary</Badge>
                            </Swatch>
                            <Swatch label="success">
                                <Badge tone="success">Active</Badge>
                            </Swatch>
                            <Swatch label="danger">
                                <Badge tone="danger">No 32¢</Badge>
                            </Swatch>
                            <Swatch label="warn">
                                <Badge tone="warn">Live</Badge>
                            </Swatch>
                            <Swatch label="neutral solid">
                                <Badge variant="solid">Ended</Badge>
                            </Swatch>
                            <Swatch label="success solid">
                                <Badge tone="success" variant="solid">
                                    Won
                                </Badge>
                            </Swatch>
                            <Swatch label="team color">
                                <Badge color="#2ECC71">68%</Badge>
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `import { Badge } from '@dimensiondev/ui/Badge';

<Badge>Multichain</Badge>
<Badge tone="highlight">Primary</Badge>
<Badge tone="success">Active</Badge>
<Badge tone="danger">No 32¢</Badge>
<Badge tone="warn">Live</Badge>
<Badge variant="solid">Ended</Badge>
<Badge tone="success" variant="solid">Won</Badge>
<Badge color="#2ECC71">68%</Badge>`,
                },
                {
                    label: 'Sizes',
                    description:
                        'md (20px, default) in rows; sm (14px) for a rank; circle for a 15px outcome icon; new for the HomeTab pill; percent for bracket win rates.',
                    render: (
                        <SwatchGrid>
                            <Swatch label="md">
                                <Badge>20x</Badge>
                            </Swatch>
                            <Swatch label="sm solid">
                                <Badge tone="highlight" variant="solid" size="sm">
                                    Rank #1
                                </Badge>
                            </Swatch>
                            <Swatch label="sm">
                                <Badge size="sm">Rank #12</Badge>
                            </Swatch>
                            <Swatch label="circle">
                                <Badge tone="success" variant="solid" size="circle">
                                    ↑
                                </Badge>
                            </Swatch>
                            <Swatch label="new">
                                <Badge tone="danger" variant="solid" size="new">
                                    New
                                </Badge>
                            </Swatch>
                            <Swatch label="label">
                                <Badge tone="warn" size="label">
                                    NEW
                                </Badge>
                            </Swatch>
                            <Swatch label="percent">
                                <Badge color="#E74C3C" size="percent">
                                    62%
                                </Badge>
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `<Badge>20x</Badge>
<Badge tone="highlight" variant="solid" size="sm">Rank #1</Badge>
<Badge size="sm">Rank #12</Badge>
<Badge tone="success" variant="solid" size="circle">↑</Badge>
<Badge tone="danger" variant="solid" size="new">New</Badge>
<Badge tone="warn" size="label">NEW</Badge>
<Badge color="#E74C3C" size="percent">62%</Badge>`,
                },
            ],
        },
        {
            slug: 'count-badge',
            title: 'Count Badge',
            description:
                'Live @dimensiondev/ui/CountBadge — an unread count on the brand color. Renders nothing at 0 and caps at 99+. Rules: /ui/data-display/badge#guidelines.',
            examples: [
                {
                    render: (
                        <SwatchGrid>
                            <Swatch label="1">
                                <CountBadge count={1} />
                            </Swatch>
                            <Swatch label="12">
                                <CountBadge count={12} />
                            </Swatch>
                            <Swatch label="120">
                                <CountBadge count={120} />
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `import { CountBadge } from '@dimensiondev/ui/CountBadge';

<CountBadge count={unreadCount} aria-label={t\`\${unreadCount} unread messages\`} />`,
                },
            ],
        },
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
                            <div className="text-sm text-gray-500 dark:text-gray-400">≈ $240.32</div>
                        </div>
                    ),
                    usage: `<div className="flex items-center gap-1">
  <strong className="text-2xl font-bold">120.5</strong>
  <TokenIcon className="size-6" />
</div>
<div className="text-sm text-gray-500 dark:text-gray-400">≈ $240.32</div>`,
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
                        <SwatchGrid>
                            <Swatch label="Lens">
                                <VerifiedIcon variant="filled" className="size-6 text-[#FB3E5D]" />
                            </Swatch>
                            <Swatch label="Farcaster">
                                <VerifiedIcon variant="filled" className="size-6 text-[#855DCD]" />
                            </Swatch>
                            <Swatch label="Twitter / X">
                                <VerifiedIcon variant="filled" className="size-6 text-twitterVerified" />
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `<VerifiedIcon variant="filled" className="size-4 text-[#FB3E5D]" /> {/* Lens */}
<VerifiedIcon variant="filled" className="size-4 text-[#855DCD]" /> {/* Farcaster */}
<VerifiedIcon variant="filled" className="size-4 text-twitterVerified" /> {/* Twitter / X */}`,
                },
            ],
        },
        {
            slug: 'profile-name',
            title: 'Profile Name',
            description:
                'Live @dimensiondev/ui/ProfileName — stacked display name (bold, truncated) over a handle. The handle is prefixed with "UID: " for a Firefly (profileSource) profile and "@" for every other source; it is hidden entirely when the handle is empty.',
            examples: [
                {
                    render: (
                        <div className="flex max-w-[220px] flex-col gap-3">
                            <Swatch label="social handle">
                                <ProfileName
                                    profile={{
                                        displayName: 'vitalik.eth',
                                        handle: 'VitalikButerin',
                                        profileSource: Source.Twitter,
                                    }}
                                />
                            </Swatch>
                            <Swatch label="Firefly (UID prefix)">
                                <ProfileName
                                    profile={{
                                        displayName: 'Firefly User',
                                        handle: '123456',
                                        profileSource: Source.Firefly,
                                    }}
                                />
                            </Swatch>
                            <Swatch label="no handle">
                                <ProfileName
                                    profile={{
                                        displayName: 'A very long display name that gets truncated',
                                        handle: '',
                                        profileSource: Source.Farcaster,
                                    }}
                                />
                            </Swatch>
                        </div>
                    ),
                    usage: `import { ProfileName } from '@dimensiondev/ui/ProfileName';

<ProfileName profile={{ displayName, handle, profileSource }} />`,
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
            slug: 'avatar-christmas-hat',
            title: 'Avatar Christmas Hat',
            description:
                'Live @dimensiondev/ui/AvatarChristmasHat — the Santa hat of the 2026 year review, worn on the avatar of everyone who generated theirs. Put it inside a `relative` box the size of the avatar; it scales with the box and sits on its top, sticking out above it, so the box must not clip overflow.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="24px">
                                <span className="relative flex size-6">
                                    <Avatar size={24} />
                                    <AvatarChristmasHat />
                                </span>
                            </Swatch>
                            <Swatch label="40px">
                                <span className="relative flex size-10">
                                    <Avatar size={40} />
                                    <AvatarChristmasHat />
                                </span>
                            </Swatch>
                            <Swatch label="88px">
                                <span className="relative flex size-[88px]">
                                    <Avatar size={88} />
                                    <AvatarChristmasHat />
                                </span>
                            </Swatch>
                        </>
                    ),
                    usage: `import { AvatarChristmasHat } from '@dimensiondev/ui/AvatarChristmasHat';

<span className="relative flex size-10">
    <Avatar src={src} size={40} />
    <AvatarChristmasHat />
</span>`,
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
            slug: 'timestamp-formatter',
            title: 'Timestamp Formatter',
            description:
                'Live @dimensiondev/ui/TimestampFormatter — relative/absolute post timestamp in the Twitter-style format (e.g. "5m", "3h", "Jun 13", "Jun 15, 2025"), localized per the required locale prop. Renders nothing until mounted, to avoid a relative-time hydration mismatch.',
            examples: [
                {
                    render: <TimestampFormatterDemo />,
                    usage: `import { TimestampFormatter } from '@dimensiondev/ui/TimestampFormatter';

<TimestampFormatter time={post.timestamp} locale={locale} />`,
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
                                <Section
                                    title="Advertisement"
                                    className="rounded-2xl border border-secondaryLine bg-bg p-4"
                                >
                                    Advertisement content goes here.
                                </Section>
                            </Swatch>
                            <Swatch label="hiddenTitle={false}">
                                <Section
                                    title="Suggested Follows"
                                    hiddenTitle={false}
                                    className="rounded-2xl border border-secondaryLine bg-bg p-4"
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
                            className="w-full max-w-md overflow-hidden rounded-lg border border-secondaryLine"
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
                            <ActivityCellActionTag icon={<VerifiedIcon variant="filled" />}>
                                Voted
                            </ActivityCellActionTag>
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
