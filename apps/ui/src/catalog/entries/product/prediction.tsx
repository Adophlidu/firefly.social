import { PredictionPlatform } from '@dimensiondev/enums';
import { ActiveTag } from '@dimensiondev/ui/ActiveTag';
import { AnimatedText } from '@dimensiondev/ui/AnimatedText';
import { ChartLabels } from '@dimensiondev/ui/ChartLabels';
import { PredictionCategorySecondaryChip } from '@dimensiondev/ui/PredictionCategorySecondaryChip';
import { PredictionCategoryVerticalDivider } from '@dimensiondev/ui/PredictionCategoryVerticalDivider';
import { PredictionEventTimeRange } from '@dimensiondev/ui/PredictionEventTimeRange';
import { PredictionPlatformIcon } from '@dimensiondev/ui/PredictionPlatformIcon';
import { PredictionPlatformName } from '@dimensiondev/ui/PredictionPlatformName';

import type { CatalogCategory } from '#/catalog/types.js';
import { ChartTooltipDemo } from '#/components/catalog/product/prediction/ChartTooltipDemo.js';
import { CountdownTimerDemo } from '#/components/catalog/product/prediction/CountdownTimerDemo.js';
import { EventTimeDemo } from '#/components/catalog/product/prediction/EventTimeDemo.js';
import { PredictionMarketResolutionDemo } from '#/components/catalog/product/prediction/PredictionMarketResolutionDemo.js';
import { PredictionPortfolioCardDemo } from '#/components/catalog/product/prediction/PredictionPortfolioCardDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const predictionCategory: CatalogCategory = {
    slug: 'prediction',
    section: 'product',
    label: 'Prediction',
    description: 'Widgets specific to prediction markets — outcome chips, price-history charts, and market resolution.',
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
            slug: 'prediction-platform-icon',
            title: 'Prediction Platform Icon',
            description: 'Live @dimensiondev/ui/PredictionPlatformIcon — per-platform mark for prediction markets.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="Polymarket">
                                <PredictionPlatformIcon platform={PredictionPlatform.Polymarket} size={24} />
                            </Swatch>
                            <Swatch label="Opinion">
                                <PredictionPlatformIcon platform={PredictionPlatform.Opinion} size={24} />
                            </Swatch>
                        </>
                    ),
                    usage: `import { PredictionPlatformIcon } from '@dimensiondev/ui/PredictionPlatformIcon';

<PredictionPlatformIcon platform={PredictionPlatform.Polymarket} size={24} />`,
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
            slug: 'prediction-portfolio-card',
            title: 'Prediction Portfolio Card',
            description:
                'Live @dimensiondev/ui/PredictionPortfolioCard — the embed shown for a `prediction_profile` post link: platform icon + name, proxy-wallet address with a copy button, and the Portfolio / PnL stat pair. The app owns the route, the telemetry, and the number formatting (it passes pre-formatted strings); see apps/web components/Prediction/PredictionProfileCardUI.tsx.',
            examples: [
                {
                    label: 'profit / loss',
                    render: <PredictionPortfolioCardDemo />,
                    usage: `import { PredictionPortfolioCard } from '@dimensiondev/ui/PredictionPortfolioCard';

<PredictionPortfolioCard
  platform={profile.platform}
  platformName={profile.platform_name}
  proxyAddress={profile.proxy}
  proxyLabel={formatAddressEthereum(profile.proxy, 4, 2)}
  portfolio={\`$\${formatPrice(profile.balance.toFixed(2))}\`}
  pnl={formatPolymarketNumber(profile.pnl, { sign: true })}
  pnlNegative={profile.pnl < 0}
  href={RouteResolver.betsProfile(profile.proxy, { platform: profile.platform })}
  onClick={handleProfileClick}
  LinkComponent={Link}
/>`,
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
    ],
};
