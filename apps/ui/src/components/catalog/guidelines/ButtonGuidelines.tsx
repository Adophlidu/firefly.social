import { ActionButton } from '@dimensiondev/ui/ActionButton';

import { type GuidelineRule, RuleList, Specimen } from '#/app/guidelines/RuleList.js';
import { Section } from '#/components/chrome/Section.js';

export const BUTTON_RULES: readonly GuidelineRule[] = [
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
        title: 'Variants',
        detail: (
            <>
                <code>primary</code> for the action the user came to do, at most one per group; <code>secondary</code>{' '}
                for Cancel, Back or Skip, placed before the primary; <code>ghost</code> for a borderless toolbar action
                (no fill until hover; an on/off toggle swaps its icon and label, and sets <code>aria-pressed</code>);{' '}
                <code>danger</code> / <code>success</code> for destructive or confirm-buy actions;{' '}
                <code>dangerSoft</code> / <code>successSoft</code> for the tinted prediction buy pair; <code>soft</code>{' '}
                for a team-tint sport chip; <code>draw</code> / <code>neutral</code> for gray sport chips. Pass{' '}
                <code>color</code> for a team-coloured fill — readable text is computed inside the component.
            </>
        ),
    },
    {
        title: 'Three sizes, chosen by surface',
        detail: (
            <>
                <code>md</code> (40px, the default) in modals, forms and cards; <code>lg</code> (48px) in bottom sheets
                and drawers; <code>modal</code> (48px below <code>md</code>, 40px from <code>md</code>) in a{' '}
                <code>Modal</code> that is a bottom sheet on mobile and a centred dialog on desktop; <code>sm</code>{' '}
                (32px) for an inline action in a header or status row, such as Deposit or Follow; <code>buy</code>{' '}
                (36px, bold) for prediction market buy chips. Do not override the height or the font size with classes.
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
                the cards) draws <code>focus-visible:ring-2 ring-highlight</code> on keyboard focus; a mouse click shows
                nothing. Do not remove it with <code>focus-visible:ring-0</code>. A button that draws its own focus
                style passes <code>enableOutline</code> and owns the whole focus look.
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

export function ButtonGuidelines() {
    return (
        <>
            <RuleList rules={BUTTON_RULES} />
            <Section title="Sizes" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
                <Specimen verdict="do" caption="sm, 32px: an inline action in a header or status row.">
                    <ActionButton size="sm">Deposit</ActionButton>
                </Specimen>
                <Specimen verdict="do" caption="buy, 36px bold: prediction market buy chips.">
                    <ActionButton size="buy" variant="successSoft">
                        Buy Yes
                    </ActionButton>
                </Specimen>
                <Specimen verdict="do" caption="md, 40px: the default for modals, forms and cards.">
                    <ActionButton>Continue</ActionButton>
                </Specimen>
                <Specimen verdict="do" caption="lg, 48px: bottom sheets and drawers.">
                    <ActionButton size="lg">Confirm</ActionButton>
                </Specimen>
                <Specimen verdict="do" caption="modal: 48px while a Modal is a bottom sheet, 40px once it is a dialog.">
                    <ActionButton size="modal">Restart</ActionButton>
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
                <Specimen verdict="do" caption="success / successSoft / dangerSoft for prediction buy pairs.">
                    <div className="flex w-full flex-col gap-2">
                        <ActionButton variant="success">Buy Yes</ActionButton>
                        <div className="flex gap-2">
                            <ActionButton variant="successSoft" size="sm" className="min-w-0 flex-1">
                                Buy Yes
                            </ActionButton>
                            <ActionButton variant="dangerSoft" size="sm" className="min-w-0 flex-1">
                                Buy No
                            </ActionButton>
                        </div>
                    </div>
                </Specimen>
                <Specimen verdict="do" caption="color fills with the team colour; text contrast is computed inside.">
                    <ActionButton color="#E74C3C" size="sm" className="min-w-0 flex-1">
                        LAL 62¢
                    </ActionButton>
                </Specimen>
                <Specimen verdict="do" caption="soft / draw: team tint and gray sport chips.">
                    <div className="flex w-full gap-2">
                        <ActionButton variant="soft" color="#E74C3C" size="sm" className="min-w-0 flex-1">
                            LAL
                        </ActionButton>
                        <ActionButton variant="draw" size="sm" className="min-w-0 flex-1">
                            Draw
                        </ActionButton>
                    </div>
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
        </>
    );
}
