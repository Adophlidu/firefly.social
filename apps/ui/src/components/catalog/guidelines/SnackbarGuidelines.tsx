import { SNACKBAR_ACTION_CLASS, SnackbarContent } from '@dimensiondev/ui/Snackbar';
import { SnackbarErrorMessage } from '@dimensiondev/ui/SnackbarErrorMessage';

import { type GuidelineRule, RuleList, Specimen } from '#/app/guidelines/RuleList.js';
import { Section } from '#/components/chrome/Section.js';

export const SNACKBAR_RULES: readonly GuidelineRule[] = [
    {
        title: 'One surface for every variant',
        detail: (
            <>
                Every snackbar sits on the same neutral card: <code>SNACKBAR_SURFACE_CLASS</code> (
                <code>bg-primaryBottom</code>, a <code>border-line</code> hairline, no shadow, <code>rounded-2xl</code>
                ). The variant never changes the fill. A custom toast passed through <code>content</code> spreads the
                same constant instead of picking its own background.
            </>
        ),
    },
    {
        title: 'The icon carries the variant',
        detail: (
            <>
                Icons are the outline glyphs, never <code>variant=&quot;filled&quot;</code>. <code>success</code>,{' '}
                <code>warning</code>, <code>info</code> and <code>default</code> show theirs in the text color; only{' '}
                <code>error</code> tints its icon with <code>text-danger</code>. A spinner or another glyph goes through{' '}
                <code>icon</code>; keep it outline, at <code>size-5</code> and in the text color.
            </>
        ),
    },
    {
        title: 'Title, then an optional muted line',
        detail: (
            <>
                The message is the medium-weight title. Anything more goes in <code>description</code> (or{' '}
                <code>SnackbarErrorMessage</code> for errors), which renders in <code>text-second</code>. No white text,
                no <code>opacity-*</code> for hierarchy.
            </>
        ),
    },
    {
        title: 'Actions are outline pills',
        detail: (
            <>
                A trailing action such as Open link or Undo uses <code>SNACKBAR_ACTION_CLASS</code>: a 28px outline pill
                on <code>border-line</code> with the shared <code>hover:bg-lightBg</code>. One action at most; the close
                button stays the muted <code>IconButton</code> that <code>SnackbarContent</code> draws.
            </>
        ),
    },
    {
        title: 'Variants use the notification vocabulary',
        detail: (
            <>
                Snackbars say <code>error</code> and <code>warning</code>, not <code>danger</code> and <code>warn</code>
                . The same words run through the whole notification path: the iframe-bridge <code>ENQUEUE_MESSAGE</code>{' '}
                <code>type</code>, the apps/web <code>enqueueErrorMessage</code> / <code>enqueueWarningMessage</code>{' '}
                helpers and the <code>snackbarError</code> / <code>snackbarWarning</code> tokens. Status components (
                <code>Badge</code>, <code>Alert</code>, <code>ActionButton</code>) use <code>danger</code> and{' '}
                <code>warn</code>, after the color tokens. Do not mix the two inside one layer.
            </>
        ),
    },
    {
        title: 'Placement keeps navigation clear',
        detail: (
            <>
                <code>SnackbarProvider</code> places the stack from <code>anchorOrigin</code>, 16px from the edges:
                top-right on desktop. On mobile apps/web anchors it <code>bottom</code> / <code>center</code> (full
                width between the gutters) and lifts it above the <code>MobileTabBar</code> or a page&apos;s bottom
                action bar through <code>containerClassName</code>, so a toast never covers the header, its back button
                or the tabs.
            </>
        ),
    },
    {
        title: 'Exceptions',
        detail: (
            <>
                Richer cards that are not status messages keep their own layout but still use the shared surface:{' '}
                <code>ChatNotificationCard</code> (agent turn finished off-screen) and the notification permission
                prompt in apps/web.
            </>
        ),
    },
];

export function SnackbarGuidelines() {
    return (
        <>
            <RuleList rules={SNACKBAR_RULES} />
            <Section title="Variants" contentClassName="flex flex-col items-start gap-2">
                <SnackbarContent variant="success">Changes saved</SnackbarContent>
                <SnackbarContent variant="error">Something went wrong</SnackbarContent>
                <SnackbarContent variant="warning">Check your connection</SnackbarContent>
                <SnackbarContent variant="info">A new version is available</SnackbarContent>
            </Section>
            <Section title="Do and don't" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <Specimen verdict="do" caption="The variant shows only through the icon.">
                    <SnackbarContent variant="success" className="min-w-0">
                        Changes saved
                    </SnackbarContent>
                </Specimen>
                <Specimen verdict="dont" caption="A colored fill with white text for a status.">
                    <div className="flex items-center gap-3 rounded-lg bg-success px-4 py-3 text-sm text-white">
                        Changes saved
                    </div>
                </Specimen>
                <Specimen verdict="do" caption="A muted second line and one outline action.">
                    <SnackbarContent
                        className="min-w-0"
                        description="The link is on your clipboard."
                        action={
                            <button type="button" className={SNACKBAR_ACTION_CLASS}>
                                Open link
                            </button>
                        }
                    >
                        Link copied
                    </SnackbarContent>
                </Specimen>
                <Specimen verdict="dont" caption="A solid primary button squeezed into the toast.">
                    <SnackbarContent
                        className="min-w-0"
                        action={
                            <button
                                type="button"
                                className="h-8 rounded-full bg-main px-4 text-xs font-bold text-primaryBottom"
                            >
                                Open link
                            </button>
                        }
                    >
                        Link copied
                    </SnackbarContent>
                </Specimen>
                <Specimen verdict="do" caption="Structured errors use SnackbarErrorMessage inside variant error.">
                    <SnackbarContent variant="error" className="min-w-0">
                        <SnackbarErrorMessage title="X login expired" message="Please sign in to X again." />
                    </SnackbarContent>
                </Specimen>
                <Specimen verdict="dont" caption="A hand-tinted icon on a non-error variant.">
                    <SnackbarContent
                        variant="success"
                        className="min-w-0"
                        icon={<span className="size-5 rounded-full bg-success" />}
                    >
                        Changes saved
                    </SnackbarContent>
                </Specimen>
            </Section>
        </>
    );
}
