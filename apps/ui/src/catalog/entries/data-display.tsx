import { DefiUnitedTier, PredictionPlatform, RestrictionType } from '@dimensiondev/enums';
import { ActiveTag } from '@dimensiondev/ui/ActiveTag';
import { ActivityCellAction } from '@dimensiondev/ui/ActivityCellAction';
import { ActivityCellActionTag } from '@dimensiondev/ui/ActivityCellActionTag';
import { AnimatedText } from '@dimensiondev/ui/AnimatedText';
import { ChartLabels } from '@dimensiondev/ui/ChartLabels';
import { Code } from '@dimensiondev/ui/Code';
import { CoverContainer } from '@dimensiondev/ui/CoverContainer';
import { DefiUnitedBadge } from '@dimensiondev/ui/DefiUnitedBadge';
import { EnsName } from '@dimensiondev/ui/EnsName';
import { PlainParagraph, VoidLineBreak } from '@dimensiondev/ui/MarkupOverrides';
import { PenaltyShootoutDots } from '@dimensiondev/ui/PenaltyShootoutDots';
import { PerpsMetric } from '@dimensiondev/ui/PerpsMetric';
import { PredictionEventTimeRange } from '@dimensiondev/ui/PredictionEventTimeRange';
import { PredictionPlatformName } from '@dimensiondev/ui/PredictionPlatformName';
import { ReplyRestrictionText } from '@dimensiondev/ui/ReplyRestrictionText';
import { Section } from '@dimensiondev/ui/Section';
import { ShrankPrice } from '@dimensiondev/ui/ShrankPrice';
import { SportFinalScore } from '@dimensiondev/ui/SportFinalScore';
import { SportLiveScore } from '@dimensiondev/ui/SportLiveScore';
import { SportScoreWithPenalty } from '@dimensiondev/ui/SportScoreWithPenalty';
import { SportTennisScoreValue } from '@dimensiondev/ui/SportTennisScoreValue';
import { Time } from '@dimensiondev/ui/Time';

import type { CatalogCategory } from '#/catalog/types.js';
import { ChartTooltipDemo } from '#/components/catalog/ChartTooltipDemo.js';
import { CountdownTimerDemo } from '#/components/catalog/CountdownTimerDemo.js';
import { EventTimeDemo } from '#/components/catalog/EventTimeDemo.js';
import { PredictionMarketResolutionDemo } from '#/components/catalog/PredictionMarketResolutionDemo.js';
import { VerifyIcon } from '#/components/catalog/real-icons.js';
import {
    SnapshotApprovalChoicesDemo,
    SnapshotQuadraticChoicesDemo,
    SnapshotRankChoicesDemo,
    SnapshotSingleChoicesDemo,
} from '#/components/catalog/SnapshotChoicesDemo.js';
import { SportCellFooterDemo } from '#/components/catalog/SportCellFooterDemo.js';
import { Swatch } from '#/components/catalog/Swatch.js';

export const dataDisplayCategory: CatalogCategory = {
    slug: 'data-display',
    label: 'Data Display',
    description: 'Token values, prices, timestamps, and badges.',
    entries: [
        {
            slug: 'token-value',
            title: 'Token Value',
            description:
                'Static style reference only. strong.text-2xl.font-bold amount, TokenIcon, and a text-gray-500 USD estimate.',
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
        {
            slug: 'shrank-price',
            title: 'Shrank Price',
            description:
                'Live @dimensiondev/ui/ShrankPrice — renders a {n}-marked leading-zero count (e.g. "0.0{4}1234") with the count subscripted, for very small token prices. Passes through plain strings unchanged.',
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
        {
            slug: 'code',
            title: 'Code',
            description: 'Live @dimensiondev/ui/Code component.',
            render: <Code>0x1a2b...9f3d</Code>,
            usage: `import { Code } from '@dimensiondev/ui/Code';

<Code>0x1a2b...9f3d</Code>`,
        },
        {
            slug: 'profile-verify-badge',
            title: 'Profile Verify Badge',
            description:
                'Static style reference only. verify.svg, colored per platform (text-[#FB3E5D] Lens / text-[#855DCD] Farcaster / text-twitterVerified).',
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
        {
            slug: 'defiunited-badge',
            title: 'DeFiUnited Badge',
            description:
                'Live @dimensiondev/ui/DefiUnitedBadge — bronze/silver/gold badge with a lingui-translated tooltip, shown next to a profile. Hover to see the tooltip. symbol/amount are optional; without them the tooltip falls back to "DeFiUnited Supporter".',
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
        {
            slug: 'time',
            title: 'Time',
            description:
                'Live @dimensiondev/ui/Time — wraps a native <time> element, normalizing dateTime to an ISO string (falls back to String(dateTime) if invalid).',
            render: <Time dateTime="2026-03-01T12:00:00Z">Mar 1, 2026</Time>,
            usage: `import { Time } from '@dimensiondev/ui/Time';

<Time dateTime="2026-03-01T12:00:00Z">Mar 1, 2026</Time>`,
        },
        {
            slug: 'section',
            title: 'Section',
            description:
                'Live @dimensiondev/ui/Section — semantic <section> with an sr-only <h2> title by default (pass hiddenTitle={false} to show it).',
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
        {
            slug: 'cover-container',
            title: 'Cover Container',
            description:
                'Live @dimensiondev/ui/CoverContainer — fixed 1200×840 layout shell with a bottom gradient overlay, used as the base for generated Red Packet cover images.',
            render: (
                <div
                    className="w-full max-w-md overflow-hidden rounded-lg border border-line"
                    style={{ aspectRatio: '1200/840' }}
                >
                    <div style={{ transform: 'scale(0.33)', transformOrigin: 'top left', width: 1200, height: 840 }}>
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
        {
            slug: 'snapshot-choices',
            title: 'Snapshot Choices',
            description:
                "Live @dimensiondev/ui/Snapshot{Single,Approval,Quadratic,Rank}Choices — voting-choice pickers for Snapshot proposals, always rendered on a white card regardless of theme (matches Snapshot's own branding). SnapshotRankChoices uses framer-motion for drag-to-reorder. Click / drag to interact.",
            render: (
                <>
                    <Swatch label="single">
                        <SnapshotSingleChoicesDemo />
                    </Swatch>
                    <Swatch label="approval (multi-select)">
                        <SnapshotApprovalChoicesDemo />
                    </Swatch>
                    <Swatch label="quadratic">
                        <SnapshotQuadraticChoicesDemo />
                    </Swatch>
                    <Swatch label="ranked (drag to reorder)">
                        <SnapshotRankChoicesDemo />
                    </Swatch>
                </>
            ),
            usage: `import { SnapshotSingleChoices } from '@dimensiondev/ui/SnapshotSingleChoices';
import { SnapshotApprovalChoices } from '@dimensiondev/ui/SnapshotApprovalChoices';
import { SnapshotQuadraticChoices } from '@dimensiondev/ui/SnapshotQuadraticChoices';
import { SnapshotRankChoices } from '@dimensiondev/ui/SnapshotRankChoices';

<SnapshotSingleChoices choices={choices} value={value} onChange={setValue} />
<SnapshotApprovalChoices choices={choices} value={values} onChange={setValues} />
<SnapshotQuadraticChoices choices={choices} value={quantities} onChange={setQuantities} />
<SnapshotRankChoices choices={choices} value={order} onChange={setOrder} />`,
        },
        {
            slug: 'ens-name',
            title: 'ENS Name',
            description:
                'Live @dimensiondev/ui/EnsName — truncates a long ENS label to 15 chars with an ellipsis, keeping the .eth (or other) suffix always visible.',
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
        {
            slug: 'perps-metric',
            title: 'Perps Metric',
            description:
                'Live @dimensiondev/ui/PerpsMetric — a label/value pair used in the perps market header; an optional description renders as a click-to-toggle tooltip.',
            render: (
                <>
                    <Swatch label="plain">
                        <PerpsMetric label="24h Volume" value="$1.2M" />
                    </Swatch>
                    <Swatch label="with description (click the label)">
                        <PerpsMetric
                            label="Funding"
                            value="0.0021%"
                            helpLabel="What is funding?"
                            description="Funding is paid periodically between long and short positions."
                        />
                    </Swatch>
                </>
            ),
            usage: `import { PerpsMetric } from '@dimensiondev/ui/PerpsMetric';

<PerpsMetric label="24h Volume" value="$1.2M" />
<PerpsMetric label="Funding" value="0.0021%" helpLabel="What is funding?" description="..." />`,
        },
        {
            slug: 'activity-cell-action',
            title: 'Activity Cell Action',
            description:
                'Live @dimensiondev/ui/ActivityCellAction and ActivityCellActionTag — a row + bordered pill used in activity-feed rows (votes, article revisions, prediction buys/sells). icon is a required ReactElement, cloned with width/height 12.',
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
        {
            slug: 'sport-score-display',
            title: 'Sport Score Display',
            description:
                'Live @dimensiondev/ui/Sport{ScoreWithPenalty,TennisScoreValue,LiveScore,FinalScore,CellFooter} — score-display primitives used across the Polymarket sports cell, activity feed, and event-detail views.',
            render: (
                <>
                    <Swatch label="score with penalty superscript">
                        <SportScoreWithPenalty score={2} penaltyScore={4} />
                    </Swatch>
                    <Swatch label="tennis score (with tie-break)">
                        <SportTennisScoreValue value={7} tieBreakScore={5} />
                    </Swatch>
                    <Swatch label="live score">
                        <SportLiveScore scores={[{ score: [2, 1] }]} period="2nd Half" />
                    </Swatch>
                    <Swatch label="final score">
                        <SportFinalScore homeTeam={null} awayTeam={null} scores={[{ score: [3, 1] }]} winResult={0} />
                    </Swatch>
                    <Swatch label="cell footer">
                        <SportCellFooterDemo />
                    </Swatch>
                </>
            ),
            usage: `import { SportScoreWithPenalty } from '@dimensiondev/ui/SportScoreWithPenalty';
import { SportTennisScoreValue } from '@dimensiondev/ui/SportTennisScoreValue';
import { SportLiveScore } from '@dimensiondev/ui/SportLiveScore';
import { SportFinalScore } from '@dimensiondev/ui/SportFinalScore';
import { SportCellFooter } from '@dimensiondev/ui/SportCellFooter';

<SportScoreWithPenalty score={2} penaltyScore={4} />
<SportLiveScore scores={scores} period="2nd Half" />
<SportFinalScore homeTeam={home} awayTeam={away} scores={scores} scoreType={scoreType} winResult={0} />
<SportCellFooter startTime={startTime} volume={volume} leagueName={leagueName} />`,
        },
        {
            slug: 'markup-overrides',
            title: 'Markup Overrides',
            description:
                "Live @dimensiondev/ui/MarkupOverrides — PlainParagraph unwraps react-markdown's <p> down to its children (avoids nested-block warnings inside profile/channel bios); VoidLineBreak drops <br> entirely. Normally passed as react-markdown `components` overrides rather than called directly — shown here called directly to prove they produce no wrapper markup.",
            render: (
                <>
                    <Swatch label="PlainParagraph (renders children, no <p>)">
                        <PlainParagraph>Just the text, no paragraph wrapper.</PlainParagraph>
                    </Swatch>
                    <Swatch label="VoidLineBreak (renders nothing)">
                        <span className="text-third">before</span>
                        <VoidLineBreak />
                        <span className="text-third">after</span>
                    </Swatch>
                </>
            ),
            usage: `import { PlainParagraph, VoidLineBreak } from '@dimensiondev/ui/MarkupOverrides';
import ReactMarkdown from 'react-markdown';

<ReactMarkdown components={{ p: PlainParagraph, br: VoidLineBreak }}>{bio}</ReactMarkdown>`,
        },
        {
            slug: 'animated-text',
            title: 'Animated Text',
            description:
                'Live @dimensiondev/ui/AnimatedText — framer-motion word-by-word fade/blur transition, used for the animated price-cents display in prediction outcome buttons.',
            render: <AnimatedText text="42.5¢" className="text-2xl font-bold" />,
            usage: `import { AnimatedText } from '@dimensiondev/ui/AnimatedText';

<AnimatedText text="42.5¢" className="text-2xl font-bold" />`,
        },
        {
            slug: 'active-tag',
            title: 'Active Tag',
            description:
                'Live @dimensiondev/ui/ActiveTag — a small pulsing dot used to mark a live/active event or market.',
            render: (
                <>
                    <Swatch label="warn (default)">
                        <ActiveTag />
                    </Swatch>
                    <Swatch label="danger">
                        <ActiveTag variant="danger" />
                    </Swatch>
                </>
            ),
            usage: `import { ActiveTag } from '@dimensiondev/ui/ActiveTag';

<ActiveTag variant="danger" />`,
        },
        {
            slug: 'prediction-event-time-range',
            title: 'Prediction Event Time Range',
            description:
                'Live @dimensiondev/ui/PredictionEventTimeRange — formats a start/end datetime pair into a single ET-zoned range string, collapsing shared year/month/day.',
            render: <PredictionEventTimeRange startTime="2026-03-01T14:00:00Z" endDate="2026-03-01T22:00:00Z" />,
            usage: `import { PredictionEventTimeRange } from '@dimensiondev/ui/PredictionEventTimeRange';

<PredictionEventTimeRange startTime={event.startTime} endDate={event.endDate} />`,
        },
        {
            slug: 'prediction-platform-name',
            title: 'Prediction Platform Name',
            description: 'Live @dimensiondev/ui/PredictionPlatformName — translated platform name, per enum value.',
            render: (
                <>
                    <Swatch label="Polymarket">
                        <PredictionPlatformName platform={PredictionPlatform.Polymarket} />
                    </Swatch>
                    <Swatch label="Opinion">
                        <PredictionPlatformName platform={PredictionPlatform.Opinion} />
                    </Swatch>
                </>
            ),
            usage: `import { PredictionPlatformName } from '@dimensiondev/ui/PredictionPlatformName';

<PredictionPlatformName platform={PredictionPlatform.Polymarket} />`,
        },
        {
            slug: 'reply-restriction-text',
            title: 'Reply Restriction Text',
            description:
                'Live @dimensiondev/ui/ReplyRestrictionText — translated description of who can reply to a post, per RestrictionType enum value.',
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
        {
            slug: 'chart-labels',
            title: 'Chart Labels',
            description:
                'Live @dimensiondev/ui/ChartLabels — legend chips shown above a prediction price-history chart. finalOutcomeLabel is a required ReactNode prop; apps/web supplies the lingui-translated "Final Outcome" text.',
            render: (
                <ChartLabels
                    isSingleMarket={false}
                    finalOutcomeLabel="Final Outcome"
                    labels={[
                        { id: 'yes', label: 'Yes', color: '#5E69FF', value: '62%' },
                        { id: 'no', label: 'No', color: '#FF372B', value: '38%', isResolved: true },
                    ]}
                />
            ),
            usage: `import { ChartLabels } from '@dimensiondev/ui/ChartLabels';
import { Trans } from '@lingui/react/macro';

<ChartLabels labels={labels} isSingleMarket={markets.length === 1} finalOutcomeLabel={<Trans>Final Outcome</Trans>} />`,
        },
        {
            slug: 'event-time',
            title: 'Event Time',
            description:
                'Live @dimensiondev/ui/EventTime — relative-day event timestamp (e.g. "2:00 PM ET · Today"). todayLabel/yesterdayLabel/tomorrowLabel are required ReactNode props; apps/web supplies the lingui-translated text.',
            render: <EventTimeDemo />,
            usage: `import { EventTime } from '@dimensiondev/ui/EventTime';
import { Trans } from '@lingui/react/macro';

<EventTime
  event={event}
  todayLabel={<Trans>Today</Trans>}
  yesterdayLabel={<Trans>Yesterday</Trans>}
  tomorrowLabel={<Trans>Tomorrow</Trans>}
/>`,
        },
        {
            slug: 'prediction-market-resolution',
            title: 'Prediction Market Resolution',
            description:
                "Live @dimensiondev/ui/PredictionMarketResolution — a connected-dashed-card timeline of a market's resolution statuses. renderStatusLabel is a required render-prop; apps/web supplies the lingui-translated, interpolated status text.",
            render: <PredictionMarketResolutionDemo />,
            usage: `import { PredictionMarketResolution } from '@dimensiondev/ui/PredictionMarketResolution';
import { Trans } from '@lingui/react/macro';

<PredictionMarketResolution
  market={market}
  renderStatusLabel={(status, outcomeLabel) => {
    switch (status) {
      case BetsMarketResolveStatus.Resolved:
        return <Trans>Final outcome: {outcomeLabel}</Trans>;
      // ...other statuses
    }
  }}
/>`,
        },
        {
            slug: 'countdown-timer',
            title: 'Countdown Timer',
            description:
                'Live @dimensiondev/ui/CountdownTimer — a live-ticking days/hours/mins/secs countdown with a slide-in digit animation, used for asset-price "goes live" timers.',
            render: <CountdownTimerDemo />,
            usage: `import { CountdownTimer } from '@dimensiondev/ui/CountdownTimer';

<CountdownTimer endTime={goLiveTimestamp} onEnd={() => refetch()} />`,
        },
        {
            slug: 'penalty-shootout-dots',
            title: 'Penalty Shootout Dots',
            description:
                'Live @dimensiondev/ui/PenaltyShootoutDots — one side of a penalty shootout as a row of dots: green = scored, red = missed, gray = pending. Grows past five kicks; renders nothing for an empty/missing outcomes array.',
            render: (
                <div className="space-y-2">
                    <PenaltyShootoutDots outcomes={[1, 2, 1, 0]} />
                    <PenaltyShootoutDots outcomes={[1, 1, 1, 1, 1, 2, 1]} />
                </div>
            ),
            usage: `import { PenaltyShootoutDots } from '@dimensiondev/ui/PenaltyShootoutDots';

<PenaltyShootoutDots outcomes={[1, 2, 1, 0]} />`,
        },
        {
            slug: 'chart-tooltip',
            title: 'Chart Tooltip',
            description:
                "Live @dimensiondev/ui/ChartTooltip — a factory that builds a recharts Tooltip content component for a market's price-history line chart. Hover the chart to see the tooltip.",
            render: <ChartTooltipDemo />,
            usage: `import { ChartTooltip } from '@dimensiondev/ui/ChartTooltip';
import { Tooltip } from 'recharts';

<Tooltip content={ChartTooltip(markets, outcomeId)} />`,
        },
    ],
};
