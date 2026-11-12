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
        title: 'Three sizes, picked by the container',
        detail: (
            <>
                <code>size=&quot;lg&quot;</code> (default) for a list that is the main content of a page or tab: 160×128
                illustration, 80px vertical padding. <code>size=&quot;md&quot;</code> inside a modal, drawer, picker or
                fixed-height panel: 120×96, 48px. <code>size=&quot;sm&quot;</code> inside a card or small widget: text
                only by default, 24px.
            </>
        ),
    },
    {
        title: 'Pick the illustration, an icon, or none',
        detail: (
            <>
                The ghost is the default for lg and md. Pass <code>illustration=&#123;SomeEmptySvg&#125;</code> for a
                feature picture (the component sizes it), <code>icon</code> for a glyph shown in a round badge, and{' '}
                <code>illustration=&#123;false&#125;</code> for text only.
            </>
        ),
    },
    {
        title: 'No spacing or colors from the caller',
        detail: (
            <>
                Spacing between the picture, message, description and action, and the text colors (
                <code>text-second</code> for both lines; never <code>text-main</code>), come from <code>size</code>. Do
                not pass margins or padding through <code>className</code> or wrap the message in a spaced element. To
                center the block in a fixed-height parent, pass <code>fill</code>.
            </>
        ),
    },
    {
        title: 'Message, optional smaller description, at most one action',
        detail: (
            <>
                <code>message</code> says what is missing (bold at lg/md, medium at sm). <code>description</code> is an
                optional hint in <code>text-xs</code> so it reads clearly below the message — do not match the message
                size. <code>action</code> holds a single <code>ActionButton</code>; never a row of buttons.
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
                        size="sm"
                        fill
                        message="No closed positions found in this wallet"
                        className="h-32 rounded-xl bg-bg p-4"
                    />
                </Specimen>
                <Specimen verdict="do" caption="One action that leads to the next step.">
                    <NoResultsFallback
                        size="sm"
                        message="No positions found"
                        action={<ActionButton size="sm">Explore markets</ActionButton>}
                    />
                </Specimen>
                <Specimen verdict="dont" caption="A row of competing buttons under the message.">
                    <NoResultsFallback
                        size="sm"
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
