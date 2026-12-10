import { type GuidelineRule, RuleList, Specimen } from '#/app/guidelines/RuleList.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

const RULES: readonly GuidelineRule[] = [
    {
        title: 'Use the Modal shell, not a bare Modal',
        detail: (
            <>
                Pass <code>title</code> with <code>enableClose</code> or <code>enableBack</code> to{' '}
                <code>@dimensiondev/ui/Modal</code>: it renders the panel, the <code>ModalTitle</code> bar and the{' '}
                <code>ModalBody</code>. Do not render your own panel div with a <code>CloseButton</code>,{' '}
                <code>BackButton</code> or <code>DialogTitle</code> inside a bare <code>&lt;Modal&gt;</code>; the ESLint
                rule <code>modal-shell/no-hand-rolled-header</code> fails on it.
            </>
        ),
    },
    {
        title: 'Style through the slots',
        detail: (
            <>
                <code>className</code> sizes the panel (width, height, <code>max-md:h-screen</code>),{' '}
                <code>panelClassName</code> sets the body padding and layout (<code>p-0</code> when the content pads
                itself), <code>titleClassName</code> adjusts the title bar (a safe-area inset, a gradient). No inline{' '}
                <code>style</code>, and no <code>onClick</code> stop handlers: the shell already stops clicks from
                reaching the backdrop.
            </>
        ),
    },
    {
        title: 'Panel background is bgModal',
        detail: (
            <>
                Every modal, dialog and drawer panel uses <code>bg-bgModal</code>: white in light mode, black in dark,
                so no <code>dark:</code> variant. The shell sets it: do not pass another background through{' '}
                <code>className</code>, and a sticky header or loading fill inside the panel uses{' '}
                <code>bg-bgModal</code> too.
            </>
        ),
    },
    {
        title: 'Fields inside a modal fill with bg-bg',
        detail: (
            <>
                Fields inside a modal fill with <code>bg-bg</code> (use <code>FormInput</code>,{' '}
                <code>FormTextarea</code> or the exported <code>formInputClassName</code>); never{' '}
                <code>bg-bgModal</code> or <code>bg-white</code>, which disappear into the panel. There is no resting
                border: the fill is the boundary. Keep a visible focus ring (
                <code>focus-visible:ring-2 ring-highlight</code>). Text is <code>text-base</code>, including
                placeholders. Padding is <code>px-4</code> (<code>FormInput</code> is <code>h-12</code>;{' '}
                <code>FormTextarea</code> uses <code>px-4 py-3</code>). Footers have no shadow or own background: use{' '}
                <code>ModalFooter</code> or plain padding.
            </>
        ),
    },
    {
        title: 'Close or back on the left, actions on the right',
        detail: (
            <>
                The top-left button is close (<code>enableClose</code>) or back (<code>enableBack</code> with{' '}
                <code>onBack</code>), never both. Back is for a step inside the modal; the first step closes. It is one
                button that turns from close into back, so keep the same title bar mounted across steps and switch the
                two props instead of rendering a second header. One header action goes in <code>titleActions</code> as
                an <code>IconButton size=&quot;lg&quot;</code> with a <code>label</code>; never a bare clickable icon.
                Below <code>md</code> a <code>ModalPanel</code> is a bottom sheet and hides close, since the drag handle
                and backdrop dismiss it; back still shows. A modal with <code>disableBackdropClose</code> keeps close on
                the sheet (<code>sheetClose</code> on a bare <code>ModalTitle</code>). A short confirm dialog passes{' '}
                <code>enableClose=&quot;escape&quot;</code>: no close button at any size, since its Cancel button,
                Escape and the backdrop close it.
            </>
        ),
    },
    {
        title: 'Title text is the shared style',
        detail: (
            <>
                The title is plain text or a <code>&lt;Trans&gt;</code>; <code>ModalTitle</code> sets the size, weight
                and colour. Do not pass <code>text-xl</code>, another colour or <code>capitalize</code>. For a title
                that can overflow, wrap it in <code>TextOverflowTooltip</code> around a <code>truncate</code> div.
            </>
        ),
    },
    {
        title: 'Desktop Modal + mobile sheet: use ResponsiveModal',
        detail: (
            <>
                When a titled dialog should be a centered <code>Modal</code> from <code>md</code> up and a{' '}
                <code>BottomSheet</code> below, use <code>@dimensiondev/ui/ResponsiveModal</code>. Do not branch on{' '}
                <code>useIsMedium</code> and mount <code>Modal</code> / <code>BottomSheet</code> yourself. The sheet
                never shows a close control (drag handle and backdrop dismiss); pass <code>enableBack</code> for
                multi-step flows. Tune sheet chrome with <code>sheetClassName</code>, <code>sheetTitleClassName</code>,{' '}
                <code>sheetBodyClassName</code> and <code>sheetContentClassName</code>.
            </>
        ),
    },
    {
        title: 'Title decided inside the modal: use ModalTitle or ResponsiveModal',
        detail: (
            <>
                When the title or the back/close choice comes from state the shell cannot see, such as a memory router
                inside it (Lucky Drop, Tips), pass that title into <code>ResponsiveModal</code> (or render{' '}
                <code>@dimensiondev/ui/ModalTitle</code> at the top of a custom composition) with the same props. Do not
                rebuild the bar from a flex row.
            </>
        ),
    },
    {
        title: 'What stays custom',
        detail: (
            <>
                Modals with no title bar by design: full-screen media viewers and image previews, the compose modal, the
                login and signup flows, and wallet-connect pickers that render a third-party UI. They may use a bare{' '}
                <code>Modal</code> as a backdrop, but must not add a hand-rolled close or title row. Menu sheets stay on{' '}
                <code>MoreActionMenu</code>, not <code>ResponsiveModal</code>.
            </>
        ),
    },
];

function HeaderBar({ left, title, right }: { left?: string; title: string; right?: string }) {
    return (
        <div className="flex w-72 items-center justify-center gap-2 rounded-xl bg-bgModal p-4 shadow-popover">
            {left ? <span className="flex size-9 items-center justify-center text-lg text-main">{left}</span> : null}
            <span className="h-6 shrink grow basis-0 text-center text-lg font-bold leading-snug text-main">
                {title}
            </span>
            {left || right ? (
                <span className="flex size-8 items-center justify-end text-highlight">{right}</span>
            ) : null}
        </div>
    );
}

export default function ModalGuidelinePage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Modal"
                description="How Firefly builds dialogs in every app. Live components: /ui/overlays/modal and /ui/overlays/modal-title."
            />
            <RuleList rules={RULES} />
            <Section title="Usage">
                <pre className="w-full overflow-x-auto rounded-xl border border-secondaryLine bg-bgModal p-4 font-mono text-xs text-main">
                    {`<Modal
    open={open}
    onClose={onClose}
    title={<Trans>Select Token</Trans>}
    enableClose
    titleActions={<IconButton icon={AddCircleIcon} label={t\`Add custom token\`} size="lg" onClick={onAdd} />}
    className="h-[70vh] w-[calc(100%-40px)] md:h-[620px] md:w-[600px]"
    panelClassName="flex min-h-0 flex-1 flex-col p-4 pt-0"
>
    {content}
</Modal>`}
                </pre>
            </Section>
            <Section title="Do and don't" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <Specimen verdict="do" caption="Close on the left, title centred, one IconButton action on the right.">
                    <HeaderBar left="×" title="Select Token" right="+" />
                </Specimen>
                <Specimen verdict="dont" caption="Close pinned top-right with a larger title: a hand-rolled header.">
                    <div className="relative w-72 rounded-xl bg-bgModal p-5 shadow-popover">
                        <span className="absolute right-3 top-3 text-main">×</span>
                        <p className="pr-8 text-center text-xl font-bold text-main">Take Profit / Stop Loss</p>
                    </div>
                </Specimen>
            </Section>
        </main>
    );
}
