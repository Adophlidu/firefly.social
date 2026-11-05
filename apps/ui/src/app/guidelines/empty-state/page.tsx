import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';

import { type GuidelineRule, RuleList, Specimen } from '#/app/guidelines/RuleList.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

const RULES: readonly GuidelineRule[] = [
    {
        title: 'Empty lists and panels are NoResultsFallback',
        detail: (
            <>
                When a list, tab or panel has nothing to show, render <code>@dimensiondev/ui/NoResultsFallback</code>.
                Do not build a per-feature <code>EmptyState</code> component; wrap NoResultsFallback if a feature needs
                fixed props.
            </>
        ),
    },
    {
        title: 'Pick the illustration, or none',
        detail: (
            <>
                The ghost is the default. Pass <code>icon</code> for a feature illustration, and{' '}
                <code>icon=&#123;false&#125;</code> for text only in small cards and inline panels.
            </>
        ),
    },
    {
        title: 'Two sizes',
        detail: (
            <>
                <code>size=&quot;lg&quot;</code> (default) for a list that fills the page;{' '}
                <code>size=&quot;sm&quot;</code> inside drawers, tabs and fixed-height containers.
            </>
        ),
    },
    {
        title: 'One message, at most one action',
        detail: (
            <>
                <code>message</code> says what is missing. <code>description</code> adds a hint when the next step is
                not obvious. <code>action</code> holds a single <code>ActionButton</code> that leads somewhere useful;
                never a row of buttons.
            </>
        ),
    },
    {
        title: 'Keep the shared caption',
        detail: (
            <>
                <code>messageClassName</code> exists for an app whose design spec sets its own caption, such as the
                uppercase caption in the apps/wallet tabs. Do not use it to restyle one screen.
            </>
        ),
    },
    {
        title: 'What is not an empty state',
        detail: (
            <>
                A whole-page zero state with a large heading and a primary call to action, such as the DM &quot;Start
                Conversation&quot; screen, is page layout and stays in the app. Sign-in prompts are{' '}
                <code>NotLoginFallback</code>.
            </>
        ),
    },
];

export default function EmptyStateGuidelinePage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Empty state"
                description="What to show when a list or panel has no data. Live component: /ui/feedback/no-results-fallback. Every placeholder picture is listed on /ui/guidelines/placeholders."
            />
            <RuleList rules={RULES} />
            <Section title="Do and don't" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <Specimen verdict="do" caption="The default: illustration and one message.">
                    <NoResultsFallback size="sm" message="No open orders" />
                </Specimen>
                <Specimen verdict="dont" caption="A hand-rolled block with its own type and spacing.">
                    <div className="flex flex-col items-center gap-1 py-4">
                        <span className="text-lg font-extrabold uppercase text-main">Nothing here!</span>
                        <span className="text-xs text-third">No open orders</span>
                    </div>
                </Specimen>
                <Specimen verdict="do" caption="Text only inside a small card.">
                    <NoResultsFallback
                        icon={false}
                        message="No closed positions found in this wallet"
                        className="h-32 w-full justify-center rounded-xl bg-bg p-4"
                    />
                </Specimen>
                <Specimen verdict="do" caption="One action that leads to the next step.">
                    <NoResultsFallback
                        size="sm"
                        icon={false}
                        message="No positions found"
                        action={<ActionButton size="sm">Explore markets</ActionButton>}
                    />
                </Specimen>
                <Specimen verdict="dont" caption="A row of competing buttons under the message.">
                    <NoResultsFallback
                        size="sm"
                        icon={false}
                        message="No positions found"
                        action={
                            <div className="flex gap-2">
                                <ActionButton size="sm">Explore</ActionButton>
                                <ActionButton size="sm" variant="secondary">
                                    Deposit
                                </ActionButton>
                                <ActionButton size="sm" variant="secondary">
                                    Learn more
                                </ActionButton>
                            </div>
                        }
                    />
                </Specimen>
            </Section>
        </main>
    );
}
