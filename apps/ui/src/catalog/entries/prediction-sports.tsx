import { PredictionPlatform } from '@dimensiondev/enums';
import { ActiveTag } from '@dimensiondev/ui/ActiveTag';
import { AnimatedText } from '@dimensiondev/ui/AnimatedText';
import { ChartLabels } from '@dimensiondev/ui/ChartLabels';
import { PenaltyShootoutDots } from '@dimensiondev/ui/PenaltyShootoutDots';
import { PerpsMetric } from '@dimensiondev/ui/PerpsMetric';
import { PredictionCategorySecondaryChip } from '@dimensiondev/ui/PredictionCategorySecondaryChip';
import { PredictionCategoryVerticalDivider } from '@dimensiondev/ui/PredictionCategoryVerticalDivider';
import { PredictionEventTimeRange } from '@dimensiondev/ui/PredictionEventTimeRange';
import { PredictionPlatformName } from '@dimensiondev/ui/PredictionPlatformName';
import { SportFinalScore } from '@dimensiondev/ui/SportFinalScore';
import { SportLiveScore } from '@dimensiondev/ui/SportLiveScore';
import { SportScoreWithPenalty } from '@dimensiondev/ui/SportScoreWithPenalty';
import { SportTennisScoreValue } from '@dimensiondev/ui/SportTennisScoreValue';

import type { CatalogCategory } from '#/catalog/types.js';
import { ChartTooltipDemo } from '#/components/catalog/prediction-sports/ChartTooltipDemo.js';
import { CountdownTimerDemo } from '#/components/catalog/prediction-sports/CountdownTimerDemo.js';
import { EventTimeDemo } from '#/components/catalog/prediction-sports/EventTimeDemo.js';
import { PredictionMarketResolutionDemo } from '#/components/catalog/prediction-sports/PredictionMarketResolutionDemo.js';
import {
    SnapshotApprovalChoicesDemo,
    SnapshotQuadraticChoicesDemo,
    SnapshotRankChoicesDemo,
    SnapshotSingleChoicesDemo,
} from '#/components/catalog/prediction-sports/SnapshotChoicesDemo.js';
import { SportCellFooterDemo } from '#/components/catalog/prediction-sports/SportCellFooterDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const predictionSportsCategory: CatalogCategory = {
    slug: 'prediction-sports',
    label: 'Prediction & Sports',
    description: 'Widgets specific to prediction markets, Snapshot governance, and live sports.',
    entries: [
        {
            slug: 'active-tag',
            title: 'Active Tag',
            description:
                'Live @dimensiondev/ui/ActiveTag — a small pulsing dot used to mark a live/active event or market.',
            examples: [
                {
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
            ],
        },
        {
            slug: 'animated-text',
            title: 'Animated Text',
            description:
                'Live @dimensiondev/ui/AnimatedText — framer-motion word-by-word fade/blur transition, used for the animated price-cents display in prediction outcome buttons.',
            examples: [
                {
                    render: <AnimatedText text="42.5¢" className="text-2xl font-bold" />,
                    usage: `import { AnimatedText } from '@dimensiondev/ui/AnimatedText';

<AnimatedText text="42.5¢" className="text-2xl font-bold" />`,
                },
            ],
        },
        {
            slug: 'chart-labels',
            title: 'Chart Labels',
            description:
                'Live @dimensiondev/ui/ChartLabels — legend chips shown above a prediction price-history chart. The "Final Outcome" suffix is built in via <Trans>.',
            examples: [
                {
                    render: (
                        <ChartLabels
                            isSingleMarket={false}
                            labels={[
                                { id: 'yes', label: 'Yes', color: '#5E69FF', value: '62%' },
                                { id: 'no', label: 'No', color: '#FF372B', value: '38%', isResolved: true },
                            ]}
                        />
                    ),
                    usage: `import { ChartLabels } from '@dimensiondev/ui/ChartLabels';

<ChartLabels labels={labels} isSingleMarket={markets.length === 1} />`,
                },
            ],
        },
        {
            slug: 'chart-tooltip',
            title: 'Chart Tooltip',
            description:
                "Live @dimensiondev/ui/ChartTooltip — a factory that builds a recharts Tooltip content component for a market's price-history line chart. Hover the chart to see the tooltip.",
            examples: [
                {
                    render: <ChartTooltipDemo />,
                    usage: `import { ChartTooltip } from '@dimensiondev/ui/ChartTooltip';
import { Tooltip } from 'recharts';

<Tooltip content={ChartTooltip(markets, outcomeId)} />`,
                },
            ],
        },
        {
            slug: 'countdown-timer',
            title: 'Countdown Timer',
            description:
                'Live @dimensiondev/ui/CountdownTimer — a live-ticking days/hours/mins/secs countdown with a slide-in digit animation, used for asset-price "goes live" timers.',
            examples: [
                {
                    render: <CountdownTimerDemo />,
                    usage: `import { CountdownTimer } from '@dimensiondev/ui/CountdownTimer';

<CountdownTimer endTime={goLiveTimestamp} onEnd={() => refetch()} />`,
                },
            ],
        },
        {
            slug: 'event-time',
            title: 'Event Time',
            description:
                'Live @dimensiondev/ui/EventTime — relative-day event timestamp (e.g. "2:00 PM ET · Today"). The relative-day labels (Today/Yesterday/Tomorrow) are built in via <Trans>.',
            examples: [
                {
                    render: <EventTimeDemo />,
                    usage: `import { EventTime } from '@dimensiondev/ui/EventTime';

<EventTime event={event} />`,
                },
            ],
        },
        {
            slug: 'penalty-shootout-dots',
            title: 'Penalty Shootout Dots',
            description:
                'Live @dimensiondev/ui/PenaltyShootoutDots — one side of a penalty shootout as a row of dots: green = scored, red = missed, gray = pending. Grows past five kicks; renders nothing for an empty/missing outcomes array.',
            examples: [
                {
                    render: (
                        <div className="space-y-2">
                            <PenaltyShootoutDots outcomes={[1, 2, 1, 0]} />
                            <PenaltyShootoutDots outcomes={[1, 1, 1, 1, 1, 2, 1]} />
                        </div>
                    ),
                    usage: `import { PenaltyShootoutDots } from '@dimensiondev/ui/PenaltyShootoutDots';

<PenaltyShootoutDots outcomes={[1, 2, 1, 0]} />`,
                },
            ],
        },
        {
            slug: 'perps-metric',
            title: 'Perps Metric',
            description:
                'Live @dimensiondev/ui/PerpsMetric — a label/value pair used in the perps market header; an optional description renders as a click-to-toggle tooltip.',
            examples: [
                {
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
            ],
        },
        {
            slug: 'prediction-category-secondary-chip',
            title: 'Prediction Category Secondary Chip',
            description:
                'Live @dimensiondev/ui/PredictionCategorySecondaryChip — pill-style secondary category filter. Also exports secondaryChipClassName, reused by the tertiary dropdown trigger for a matching look.',
            examples: [
                {
                    render: (
                        <div className="flex gap-2">
                            <PredictionCategorySecondaryChip isActive>Live</PredictionCategorySecondaryChip>
                            <PredictionCategorySecondaryChip>Upcoming</PredictionCategorySecondaryChip>
                        </div>
                    ),
                    usage: `import { PredictionCategorySecondaryChip } from '@dimensiondev/ui/PredictionCategorySecondaryChip';

<PredictionCategorySecondaryChip isActive={isActive}>Live</PredictionCategorySecondaryChip>`,
                },
            ],
        },
        {
            slug: 'prediction-category-vertical-divider',
            title: 'Prediction Category Vertical Divider',
            description:
                'Live @dimensiondev/ui/PredictionCategoryVerticalDivider — a "｜" separator used between prediction category nav items.',
            examples: [
                {
                    render: (
                        <div className="flex items-center gap-2">
                            <span>Sports</span>
                            <PredictionCategoryVerticalDivider />
                            <span>Crypto</span>
                        </div>
                    ),
                    usage: `import { PredictionCategoryVerticalDivider } from '@dimensiondev/ui/PredictionCategoryVerticalDivider';

<span>Sports</span>
<PredictionCategoryVerticalDivider />
<span>Crypto</span>`,
                },
            ],
        },
        {
            slug: 'prediction-event-time-range',
            title: 'Prediction Event Time Range',
            description:
                'Live @dimensiondev/ui/PredictionEventTimeRange — formats a start/end datetime pair into a single ET-zoned range string, collapsing shared year/month/day.',
            examples: [
                {
                    render: (
                        <PredictionEventTimeRange startTime="2026-03-01T14:00:00Z" endDate="2026-03-01T22:00:00Z" />
                    ),
                    usage: `import { PredictionEventTimeRange } from '@dimensiondev/ui/PredictionEventTimeRange';

<PredictionEventTimeRange startTime={event.startTime} endDate={event.endDate} />`,
                },
            ],
        },
        {
            slug: 'prediction-market-resolution',
            title: 'Prediction Market Resolution',
            description:
                "Live @dimensiondev/ui/PredictionMarketResolution — a connected-dashed-card timeline of a market's resolution statuses, with the status text built in via <Trans>.",
            examples: [
                {
                    render: <PredictionMarketResolutionDemo />,
                    usage: `import { PredictionMarketResolution } from '@dimensiondev/ui/PredictionMarketResolution';

<PredictionMarketResolution market={market} />`,
                },
            ],
        },
        {
            slug: 'prediction-platform-name',
            title: 'Prediction Platform Name',
            description: 'Live @dimensiondev/ui/PredictionPlatformName — translated platform name, per enum value.',
            examples: [
                {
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
            slug: 'sport-score-display',
            title: 'Sport Score Display',
            description:
                'Live @dimensiondev/ui/Sport{ScoreWithPenalty,TennisScoreValue,LiveScore,FinalScore,CellFooter} — score-display primitives used across the Polymarket sports cell, activity feed, and event-detail views.',
            examples: [
                {
                    label: 'ScoreWithPenalty',
                    description: 'Score with a penalty-shootout superscript.',
                    render: <SportScoreWithPenalty score={2} penaltyScore={4} />,
                    usage: `import { SportScoreWithPenalty } from '@dimensiondev/ui/SportScoreWithPenalty';

<SportScoreWithPenalty score={2} penaltyScore={4} />`,
                },
                {
                    label: 'TennisScoreValue',
                    description: 'Tennis score with an optional tie-break value.',
                    render: <SportTennisScoreValue value={7} tieBreakScore={5} />,
                    usage: `import { SportTennisScoreValue } from '@dimensiondev/ui/SportTennisScoreValue';

<SportTennisScoreValue value={7} tieBreakScore={5} />`,
                },
                {
                    label: 'LiveScore',
                    render: <SportLiveScore scores={[{ score: [2, 1] }]} period="2nd Half" />,
                    usage: `import { SportLiveScore } from '@dimensiondev/ui/SportLiveScore';

<SportLiveScore scores={scores} period="2nd Half" />`,
                },
                {
                    label: 'FinalScore',
                    render: (
                        <SportFinalScore homeTeam={null} awayTeam={null} scores={[{ score: [3, 1] }]} winResult={0} />
                    ),
                    usage: `import { SportFinalScore } from '@dimensiondev/ui/SportFinalScore';

<SportFinalScore homeTeam={home} awayTeam={away} scores={scores} scoreType={scoreType} winResult={0} />`,
                },
                {
                    label: 'CellFooter',
                    description: 'Start time, volume, and league name row shown under a sports market cell.',
                    render: <SportCellFooterDemo />,
                    usage: `import { SportCellFooter } from '@dimensiondev/ui/SportCellFooter';

<SportCellFooter startTime={startTime} volume={volume} leagueName={leagueName} />`,
                },
            ],
        },
    ],
};
