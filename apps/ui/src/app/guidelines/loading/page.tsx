import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Skeleton } from '@dimensiondev/ui/Skeleton';

import { type GuidelineRule, RuleList, Specimen } from '#/app/guidelines/RuleList.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

const RULES: readonly GuidelineRule[] = [
    {
        title: 'Skeleton when the layout is known, spinner when it is not',
        detail: (
            <>
                Use a skeleton for a feed, a card, a profile header or a list of rows, so nothing jumps when the content
                lands. Use a spinner for actions (submitting, signing, refreshing), modal bodies and the first load of a
                whole page. Never show both for the same region.
            </>
        ),
    },
    {
        title: 'Skip both for short waits the user started',
        detail: <>Under about 300 ms, such as toggling a switch: disable the control, or show a spinner inside it.</>,
    },
    {
        title: 'Spinners are LoadingIcon on a four-step scale',
        detail: (
            <>
                <code>sm</code> 16px inline and in buttons, <code>md</code> 20px rows and inputs, <code>lg</code> 24px
                (default) cards, sections and modal bodies, <code>xl</code> 32px full pages. A number only for a spinner
                that fills a fixed slot sized elsewhere (an avatar overlay, a switch thumb). No hand-rolled{' '}
                <code>animate-spin</code>, and never wrap <code>LoadingIcon</code> in another spinning element.
            </>
        ),
    },
    {
        title: 'Spinner color follows the text',
        detail: (
            <>
                It uses <code>currentColor</code>: <code>text-second</code> on a page, <code>text-white</code> on media
                or a filled button. It stops under <code>prefers-reduced-motion</code>. <code>Loading</code> centres an
                lg spinner in a region; <code>FootballLoading</code> is for sports surfaces only.
            </>
        ),
    },
    {
        title: 'Skeletons use the skeleton fill',
        detail: (
            <>
                <code>Skeleton</code> or <code>bg-skeleton animate-pulse motion-reduce:animate-none</code>: #ececef in
                light, 14% white in dark, visible on both primaryBottom and bg. Not <code>bg-bg</code>, which is nearly
                invisible on white. How to build one: /ui/guidelines/skeleton.
            </>
        ),
    },
];

export default function LoadingGuidelinePage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Loading"
                description="How Firefly shows that something is loading, in every app. Live components: /ui/feedback/loading and /ui/feedback/skeleton."
            />
            <RuleList rules={RULES} />
            <Section title="Spinner scale">
                {(['sm', 'md', 'lg', 'xl'] as const).map((size) => (
                    <div key={size} className="flex w-20 flex-col items-center gap-2">
                        <div className="flex h-10 items-center text-second">
                            <LoadingIcon size={size} />
                        </div>
                        <span className="font-mono text-xs text-second">
                            {size} · {size === 'sm' ? 16 : size === 'md' ? 20 : size === 'lg' ? 24 : 32}
                        </span>
                    </div>
                ))}
            </Section>
            <Section title="Do and don't" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <Specimen verdict="do" caption="A skeleton that mirrors the row it stands in for.">
                    <div className="flex w-56 items-center gap-3">
                        <Skeleton className="size-10 shrink-0 rounded-full" />
                        <div className="flex flex-1 flex-col gap-2">
                            <Skeleton className="h-3.5 w-3/4" />
                            <Skeleton className="h-3.5 w-1/2" />
                        </div>
                    </div>
                </Specimen>
                <Specimen verdict="dont" caption="bg-bg placeholders: on white they disappear.">
                    <div className="flex w-56 animate-pulse items-center gap-3">
                        <div className="size-10 shrink-0 rounded-full bg-bg" />
                        <div className="flex flex-1 flex-col gap-2">
                            <div className="h-3.5 w-3/4 rounded bg-bg" />
                            <div className="h-3.5 w-1/2 rounded bg-bg" />
                        </div>
                    </div>
                </Specimen>
            </Section>
        </main>
    );
}
