import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Badge } from '@dimensiondev/ui/Badge';
import { ChartOddsPill } from '@dimensiondev/ui/ChartOddsPill';
import { ColorInitial } from '@dimensiondev/ui/ColorInitial';
import { CountBadge } from '@dimensiondev/ui/CountBadge';

import { type GuidelineRule, RuleList, Specimen } from '#/app/guidelines/RuleList.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

const RULES: readonly GuidelineRule[] = [
    {
        title: 'Small labels are Badge',
        detail: (
            <>
                A status, a category, a chain or network name, a leverage or a rank next to a title uses{' '}
                <code>@dimensiondev/ui/Badge</code>. Do not hand-roll <code>rounded bg-… px-1.5 text-xs</code> spans.
            </>
        ),
    },
    {
        title: 'A badge is not a button',
        detail: (
            <>
                Badges never take <code>onClick</code>. Filters and switchers are <code>Tabs</code>; actions are{' '}
                <code>ActionButton</code>. The 4px radius keeps a badge from reading as a pill-shaped button.
            </>
        ),
    },
    {
        title: 'Tone carries meaning',
        detail: (
            <>
                <code>neutral</code> (default) for plain facts; <code>success</code> and <code>danger</code> for
                gain/loss, yes/no or long/short; <code>warn</code> for live or pending; <code>highlight</code> for
                Primary or Default. Never pick a tone for decoration.
            </>
        ),
    },
    {
        title: 'Soft by default, solid rarely',
        detail: (
            <>
                <code>soft</code> is a tinted fill with toned text and suits rows and lists. Use{' '}
                <code>variant=&quot;solid&quot;</code> only when the label must stand out from soft neighbours, such as
                an ended state or a top-10 rank.
            </>
        ),
    },
    {
        title: 'Sizes and team colour',
        detail: (
            <>
                <code>md</code> (20px, default) in rows; <code>sm</code> (14px) for a rank; <code>circle</code> for a
                15px outcome icon; <code>new</code> for the HomeTab pill; <code>label</code> (16px) for
                PredictionMarketMeta NEW; <code>percent</code> for bracket win rates. Pass <code>color</code> for a team
                fill — readable text is computed inside. Do not override height, radius, font size or colors with
                classes; spacing such as <code>ml-2.5</code> is fine.
            </>
        ),
    },
    {
        title: 'Unread counts are CountBadge',
        detail: (
            <>
                <code>CountBadge</code> takes a <code>count</code>, renders nothing at 0 and caps at 99+, on the brand
                color. Give it an <code>aria-label</code> that says what is counted.
            </>
        ),
    },
    {
        title: 'Exceptions',
        detail: (
            <>
                The apps/wallet ui-v2 screens keep their own success, danger and action-primary tags until the ui-v2
                palette and the shared tokens are merged. Overlay labels on media (a video duration) and status pills
                over activity covers (<code>ActivityStatusTag</code>) are their own components.
            </>
        ),
    },
];

export default function BadgeGuidelinePage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Badge"
                description="Small non-interactive labels and unread counts. Live components: /ui/data-display/badge and /ui/data-display/count-badge."
            />
            <RuleList rules={RULES} />
            <Section title="Tones" contentClassName="flex flex-wrap items-center gap-3">
                <Badge>Neutral</Badge>
                <Badge tone="highlight">Highlight</Badge>
                <Badge tone="success">Success</Badge>
                <Badge tone="danger">Danger</Badge>
                <Badge tone="warn">Warn</Badge>
                <Badge variant="solid">Solid</Badge>
                <Badge tone="success" variant="solid">
                    Won
                </Badge>
                <Badge tone="highlight" variant="solid" size="sm">
                    Rank #1
                </Badge>
                <Badge tone="danger" variant="solid" size="new">
                    New
                </Badge>
                <Badge tone="warn" size="label">
                    NEW
                </Badge>
                <Badge color="#2ECC71" size="percent">
                    68%
                </Badge>
                <CountBadge count={8} />
            </Section>
            <Section title="Do and don't" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <Specimen verdict="do" caption="A neutral badge next to the value it describes.">
                    <div className="flex items-center gap-2 text-sm font-semibold text-main">
                        ETH-USD <Badge>25x</Badge>
                    </div>
                </Specimen>
                <Specimen verdict="dont" caption="A badge-shaped button: use an ActionButton or Tabs instead.">
                    <button type="button" className="rounded bg-lightBg px-1.5 text-xs font-medium text-second">
                        Filter
                    </button>
                </Specimen>
                <Specimen verdict="do" caption="Tone matches meaning: success for Yes, danger for No.">
                    <div className="flex gap-2">
                        <Badge tone="success">Yes 68¢</Badge>
                        <Badge tone="danger">No 32¢</Badge>
                    </div>
                </Specimen>
                <Specimen verdict="dont" caption="A hand-rolled tag with its own fill, radius and height.">
                    <span className="rounded-full bg-[#f0f0f0] px-2 py-1 text-sm font-bold text-second">FINAL</span>
                </Specimen>
                <Specimen
                    verdict="do"
                    caption="Badge next to an action: shapes differ, so the badge never looks clickable."
                >
                    <div className="flex w-full items-center gap-2">
                        <Badge tone="highlight">Primary</Badge>
                        <ActionButton size="sm" className="ml-auto">
                            Edit
                        </ActionButton>
                    </div>
                </Specimen>
                <Specimen verdict="dont" caption="Tone as decoration: warn on a plain fact.">
                    <Badge tone="warn">Multichain</Badge>
                </Specimen>
            </Section>
            <Section title="Team colour marks" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <Specimen
                    verdict="do"
                    caption="ColorInitial: logo or initial on the team colour; contrast is computed inside."
                >
                    <div className="flex items-center gap-3">
                        <ColorInitial color="#E74C3C" label="Lakers" className="size-12 rounded-lg text-xl font-bold" />
                        <ColorInitial
                            color="#2ECC71"
                            label="Celtics"
                            className="size-8 rounded-full text-xs font-bold"
                        />
                    </div>
                </Specimen>
                <Specimen verdict="do" caption="ChartOddsPill: stacked name + odds for the sports price chart.">
                    <ChartOddsPill name="Lakers" odds="62%" color="#E74C3C" />
                </Specimen>
            </Section>
        </main>
    );
}
