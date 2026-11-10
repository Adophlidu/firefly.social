import { ActionButton } from '@dimensiondev/ui/ActionButton';

import { type GuidelineRule, RuleList, Specimen } from '#/app/guidelines/RuleList.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

const RULES: readonly GuidelineRule[] = [
    {
        title: 'Every text button that commits an action is ActionButton',
        detail: (
            <>
                Modal and sheet footers, form submits, confirmations, and the call to action in an empty or error state
                use <code>@dimensiondev/ui/ActionButton</code>. Do not put <code>bg-main text-primaryBottom</code> on a
                bare <code>&lt;button&gt;</code> or <code>ClickableButton</code>.
            </>
        ),
    },
    {
        title: 'Three variants',
        detail: (
            <>
                <code>primary</code> for the action the user came to do, at most one per group; <code>secondary</code>{' '}
                for Cancel, Back or Skip, placed before the primary; <code>danger</code> for an action that deletes or
                disconnects something.
            </>
        ),
    },
    {
        title: 'Three sizes, chosen by surface',
        detail: (
            <>
                <code>md</code> (40px, the default) in modals, forms and cards; <code>lg</code> (48px) in bottom sheets
                and drawers; <code>sm</code> (32px) for an inline action in a header or status row, such as Deposit or
                Follow. Do not override the height or the font size with classes.
            </>
        ),
    },
    {
        title: 'Pill shape',
        detail: (
            <>
                <code>md</code> and <code>lg</code> are fully rounded; <code>sm</code> is <code>rounded-lg</code>. Do
                not override the radius.
            </>
        ),
    },
    {
        title: 'Full width by default',
        detail: (
            <>
                A button fills its row, and a Cancel / Confirm pair splits it evenly. For a content-width button pass{' '}
                <code>className=&quot;w-auto flex-none&quot;</code>; inside a column flex container add{' '}
                <code>flex-none</code> so the button does not stretch vertically. A fixed width such as{' '}
                <code>w-[120px]</code> is fine for a form Save button.
            </>
        ),
    },
    {
        title: 'Loading and disabled are props',
        detail: (
            <>
                <code>loading</code> shows a spinner next to the label and disables the button; <code>onlyLoading</code>{' '}
                replaces the label with the spinner. <code>disabled</code> dims the button to 50%. Do not add{' '}
                <code>disabled:opacity-*</code> classes.
            </>
        ),
    },
    {
        title: 'Keyboard focus shows a ring',
        detail: (
            <>
                Every button built on <code>ClickableButton</code> (<code>ActionButton</code>, <code>IconButton</code>,
                the cards) draws <code>focus-visible:ring-2 ring-highlight/40</code> on keyboard focus; a mouse click
                shows nothing. Do not remove it with <code>focus-visible:ring-0</code>. A button that draws its own
                focus style passes <code>enableOutline</code> and owns the whole focus look.
            </>
        ),
    },
    {
        title: 'What stays hand-rolled',
        detail: (
            <>
                Icon-only controls (<code>IconButton</code>); filter chips and selected pills (<code>Tabs</code>); state
                toggles such as Follow or Watch; the composer Send button; the sidebar Post button with its collapse
                animation; snackbar actions (<code>SNACKBAR_ACTION_CLASS</code>); and branded buttons such as the signup{' '}
                <code>SquareButton</code>.
            </>
        ),
    },
];

export default function ButtonGuidelinePage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Button"
                description="Text buttons that commit an action. Live component: /ui/buttons/action-button."
            />
            <RuleList rules={RULES} />
            <Section title="Sizes" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-3">
                <Specimen verdict="do" caption="sm, 32px: an inline action in a header or status row.">
                    <ActionButton size="sm">Deposit</ActionButton>
                </Specimen>
                <Specimen verdict="do" caption="md, 40px: the default for modals, forms and cards.">
                    <ActionButton>Continue</ActionButton>
                </Specimen>
                <Specimen verdict="do" caption="lg, 48px: bottom sheets and drawers.">
                    <ActionButton size="lg">Confirm</ActionButton>
                </Specimen>
            </Section>
            <Section title="Do and don't" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <Specimen verdict="do" caption="A Cancel / Confirm pair: secondary first, both the same size.">
                    <div className="flex w-full gap-2">
                        <ActionButton variant="secondary">Cancel</ActionButton>
                        <ActionButton>Confirm</ActionButton>
                    </div>
                </Specimen>
                <Specimen verdict="dont" caption="A hand-rolled CTA with its own height, radius and font size.">
                    <button
                        type="button"
                        className="h-9 w-full rounded-lg bg-main text-sm font-bold text-primaryBottom"
                    >
                        Confirm
                    </button>
                </Specimen>
                <Specimen verdict="do" caption="danger for an action that deletes or disconnects something.">
                    <ActionButton variant="danger">Disconnect</ActionButton>
                </Specimen>
                <Specimen
                    verdict="dont"
                    caption="Two primary buttons side by side: the user cannot tell which to pick."
                >
                    <div className="flex w-full gap-2">
                        <ActionButton>Save draft</ActionButton>
                        <ActionButton>Post</ActionButton>
                    </div>
                </Specimen>
            </Section>
        </main>
    );
}
