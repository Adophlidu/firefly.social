import { ChartOddsPill } from '@dimensiondev/ui/ChartOddsPill';
import { ColorInitial } from '@dimensiondev/ui/ColorInitial';
import { PenaltyShootoutDots } from '@dimensiondev/ui/PenaltyShootoutDots';
import { SportEventDetailSkeleton } from '@dimensiondev/ui/SportEventDetailSkeleton';
import { SportFinalScore } from '@dimensiondev/ui/SportFinalScore';
import { SportLiveScore } from '@dimensiondev/ui/SportLiveScore';
import { SportRecommendationsSkeleton } from '@dimensiondev/ui/SportRecommendationsSkeleton';
import { SportScoreWithPenalty } from '@dimensiondev/ui/SportScoreWithPenalty';
import { SportTennisScoreValue } from '@dimensiondev/ui/SportTennisScoreValue';

import type { CatalogCategory } from '#/catalog/types.js';
import { SportCellFooterDemo } from '#/components/catalog/product/sports/SportCellFooterDemo.js';
import { SportLineSelectorDemo } from '#/components/catalog/product/sports/SportLineSelectorDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';
import { SwatchGrid } from '#/components/catalog/shared/SwatchGrid.js';

const SOLID_LOGO_DATA_URI =
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="%23582C83"/><text x="16" y="21" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="11" fill="%23FDB927">MIN</text></svg>';

const DARK_LOGO_DATA_URI =
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="%23000" d="M16 2 28 16 16 30 4 16Z"/><circle cx="16" cy="16" r="3" fill="%23ef4444"/></svg>';

const LIGHT_LOGO_DATA_URI =
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><text x="16" y="21" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="14" fill="%23fff">1W</text></svg>';

export const sportsCategory: CatalogCategory = {
    slug: 'sports',
    section: 'product',
    label: 'Sports',
    description: 'Live-sports widgets — score displays, penalty shootouts, line selectors, and loading skeletons.',
    entries: [
        {
            slug: 'color-initial',
            title: 'Color Initial',
            description:
                'Live @dimensiondev/ui/ColorInitial — a team mark: logo (with a dark-mode white backdrop and no inset padding so full-bleed squares fill the box while dark transparent logos stay legible) when available, otherwise initials from label on the team colour with readable text computed inside. Size and shape come from className.',
            examples: [
                {
                    render: (
                        <SwatchGrid>
                            <Swatch label="solid logo">
                                <ColorInitial
                                    label="MIN"
                                    logo={SOLID_LOGO_DATA_URI}
                                    className="size-12 rounded-lg text-xl font-bold"
                                />
                            </Swatch>
                            <Swatch label="dark logo">
                                <ColorInitial
                                    label="OT2"
                                    logo={DARK_LOGO_DATA_URI}
                                    className="size-12 rounded-lg text-xl font-bold"
                                />
                            </Swatch>
                            <Swatch label="white logo">
                                <ColorInitial
                                    label="1WIN"
                                    logo={LIGHT_LOGO_DATA_URI}
                                    className="size-12 rounded-lg text-xl font-bold"
                                />
                            </Swatch>
                            <Swatch label="initial">
                                <ColorInitial
                                    color="#E74C3C"
                                    label="Lakers"
                                    className="size-12 rounded-lg text-xl font-bold"
                                />
                            </Swatch>
                            <Swatch label="circle">
                                <ColorInitial
                                    color="#2ECC71"
                                    label="Celtics"
                                    className="size-8 rounded-full text-xs font-bold"
                                />
                            </Swatch>
                            <Swatch label="3-letter (raw)">
                                <ColorInitial
                                    color="#3498DB"
                                    label="nyk"
                                    initialLength={3}
                                    className="size-12 rounded-lg text-sm font-bold"
                                />
                            </Swatch>
                            <Swatch label="uppercase">
                                <ColorInitial
                                    color="#3498DB"
                                    label="nyk"
                                    initialLength={3}
                                    uppercase
                                    className="size-12 rounded-lg text-sm font-bold"
                                />
                            </Swatch>
                            <Swatch label="fallback">
                                <ColorInitial label="TBD" className="size-12 rounded-lg text-xl font-bold" />
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `import { ColorInitial } from '@dimensiondev/ui/ColorInitial';

<ColorInitial color={team.color} label={team.name} logo={team.logo} className="size-12 rounded-lg text-xl font-bold" />
<ColorInitial color={team.color} label={team.name} logo={team.logo} logoScale={0.6} tintLogoBackground />
<ColorInitial color={team.color} label={team.name} initialLength={3} />
<ColorInitial color={team.color} label={team.name} initialLength={3} uppercase />`,
                },
            ],
        },
        {
            slug: 'chart-odds-pill',
            title: 'Chart Odds Pill',
            description:
                'Live @dimensiondev/ui/ChartOddsPill — stacked name + odds for the sports price chart SideOddsLabel. Team colour fill with readable text computed inside; the name truncates at 6.5rem.',
            examples: [
                {
                    render: (
                        <div className="flex gap-3">
                            <ChartOddsPill name="Lakers" odds="62%" color="#E74C3C" />
                            <ChartOddsPill name="Celtics" odds="38%" color="#2ECC71" />
                            <ChartOddsPill name="Very Long Team Name" odds="12%" color="#3498DB" />
                        </div>
                    ),
                    usage: `import { ChartOddsPill } from '@dimensiondev/ui/ChartOddsPill';

<ChartOddsPill name={team.name} odds={pct} color={team.color} />`,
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
            slug: 'sport-line-selector',
            title: 'Sport Line Selector',
            description:
                'Live @dimensiondev/ui/SportLineSelector — a row of toggle chips for picking a spread/total line (e.g. "-2.5" / "+2.5"). Renders nothing for a single-line market. Click a chip to select it.',
            examples: [
                {
                    render: <SportLineSelectorDemo />,
                    usage: `import { SportLineSelector } from '@dimensiondev/ui/SportLineSelector';

<SportLineSelector lines={availableLines} selectedLine={selectedLine} onSelect={setSelectedLine} />`,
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
        {
            slug: 'sport-event-detail-skeleton',
            title: 'Sport Event Detail Skeleton',
            description:
                'Live @dimensiondev/ui/SportEventDetailSkeleton — full-page loading placeholder for the Polymarket sport event detail route.',
            examples: [
                {
                    render: (
                        <div className="max-h-96 w-full max-w-md overflow-hidden rounded-lg border border-secondaryLine">
                            <SportEventDetailSkeleton />
                        </div>
                    ),
                    usage: `import { SportEventDetailSkeleton } from '@dimensiondev/ui/SportEventDetailSkeleton';

<SportEventDetailSkeleton />`,
                },
            ],
        },
        {
            slug: 'sport-recommendations-skeleton',
            title: 'Sport Recommendations Skeleton',
            description:
                'Live @dimensiondev/ui/SportRecommendationsSkeleton — loading placeholder for the sport event sidebar recommendations list.',
            examples: [
                {
                    render: (
                        <div className="w-full max-w-sm">
                            <SportRecommendationsSkeleton />
                        </div>
                    ),
                    usage: `import { SportRecommendationsSkeleton } from '@dimensiondev/ui/SportRecommendationsSkeleton';

<SportRecommendationsSkeleton />`,
                },
            ],
        },
    ],
};
