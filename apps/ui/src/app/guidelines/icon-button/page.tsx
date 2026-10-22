import { IconButtonDosAndDonts, IconButtonScale } from '#/app/guidelines/icon-button/IconButtonSpecimens.js';
import { type GuidelineRule, RuleList } from '#/app/guidelines/RuleList.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

const RULES: readonly GuidelineRule[] = [
    {
        title: 'Use IconButton for every icon-only control',
        detail: (
            <>
                <code>@dimensiondev/ui/IconButton</code>, or a preset built on it (<code>CloseButton</code>,{' '}
                <code>BackButton</code>, <code>ClearButton</code>, <code>RemoveButton</code>,{' '}
                <code>CopyTextButton</code>). A bare <code>&lt;button&gt;</code> or <code>ClickableButton</code> around
                an icon is not allowed.
            </>
        ),
    },
    {
        title: 'Three sizes',
        detail: (
            <>
                <code>sm</code> 28px box with a 16px glyph for list rows and inputs; <code>md</code> 32px / 20px, the
                default, for toolbars and cards; <code>lg</code> 36px / 24px for page headers and modal title bars. The
                glyph is always about 60% of the box. Do not override the box or glyph size with classes.
            </>
        ),
    },
    {
        title: 'Icons come from the Firefly icon set',
        detail: (
            <>
                <code>icon</code> takes a component from <code>@dimensiondev/icons</code>; anything else does not
                type-check. A missing glyph is added with the <code>design-icon</code> skill. Use <code>iconProps</code>{' '}
                for a color or <code>variant=&quot;filled&quot;</code> for an active state.
            </>
        ),
    },
    {
        title: 'Every icon button has a tooltip',
        detail: (
            <>
                <code>label</code> is required: it is the tooltip and the accessible name. Pass <code>tooltip</code>{' '}
                only for richer content, such as a shortcut hint; <code>label</code> stays the accessible name.
            </>
        ),
    },
    {
        title: 'The tooltip wraps the button, not the icon',
        detail: (
            <>
                A tooltip is positioned from the element it wraps, so <code>&lt;Tooltip&gt;</code> goes around the whole
                control (the <code>&lt;button&gt;</code>, <code>MenuButton</code> or <code>PopoverButton</code>), never
                around the glyph inside it. Wrapping the icon anchors the tooltip inside the button&apos;s padding, and
                two neighbouring buttons end up with tooltips at different heights. <code>IconButton</code> does this
                for you; for a hand-rolled trigger pass <code>tooltip</code> to <code>MoreActionMenu</code> instead of
                nesting a <code>Tooltip</code> in <code>button</code>.
            </>
        ),
    },
    {
        title: 'Hover changes the background',
        detail: (
            <>
                <code>hover:bg-lightBg</code> is built in, with the same fill on press and a focus ring for keyboards.
                On a colored surface, swap the fill (for example <code>hover:bg-snackbarCloseHover</code>), never remove
                it.
            </>
        ),
    },
    {
        title: 'Rounded square or circle',
        detail: (
            <>
                The default is a rounded square (<code>rounded-md</code> at sm, <code>rounded-lg</code> at md and lg).{' '}
                <code>shape=&quot;circle&quot;</code> is allowed where the surrounding surface is round: post actions,
                media controls, overlay badges, filled send buttons.
            </>
        ),
    },
    {
        title: 'What stays hand-rolled',
        detail: (
            <>
                Post actions (collect, comment, repost) with their brand-tinted press animation; filled primary send and
                stop buttons in composers; overlay badges pinned to a corner of a card, avatar or tab; logo tabs and
                token or crypto selectors whose glyph is a brand mark or an illustration from{' '}
                <code>@dimensiondev/assets</code>; and the wallet&apos;s large pill controls (send, chart collapse, the
                44px deposit copy button, swap direction). Everything else is an <code>IconButton</code>.
            </>
        ),
    },
];

export default function IconButtonGuidelinePage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Icon button"
                description="How Firefly builds icon-only controls in every app. IconButton enforces most of these rules in its types; the rest are for review."
            />
            <RuleList rules={RULES} />
            <Section
                title="Size scale"
                description="Dashed outline = the button box. Hover each one for the background and tooltip."
            >
                <IconButtonScale />
            </Section>
            <Section title="Do and don't" contentClassName="flex w-full">
                <IconButtonDosAndDonts />
            </Section>
        </main>
    );
}
