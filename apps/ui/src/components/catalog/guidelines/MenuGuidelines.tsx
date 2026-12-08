import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { MenuListItem } from '@dimensiondev/ui/MenuListItem';

import { type GuidelineRule, RuleList, Specimen } from '#/app/guidelines/RuleList.js';
import { Section } from '#/components/chrome/Section.js';

export const MENU_RULES: readonly GuidelineRule[] = [
    {
        title: 'Every dropdown menu is MoreActionMenu + MenuGroup',
        detail: (
            <>
                The trigger and transition come from <code>@dimensiondev/ui/MoreActionMenu</code> (pass{' '}
                <code>menuButton</code> for a custom trigger), the panel from <code>MenuGroup</code>, and each row is a
                headless <code>MenuItem</code>. Do not build a menu from <code>Popover</code> /{' '}
                <code>PopoverPanel</code> or a bare <code>MenuItems</code>: you lose the shared card,{' '}
                <code>z-menu</code> stacking, keyboard navigation and Esc to close.
            </>
        ),
    },
    {
        title: 'Two kinds of menu, two row components',
        detail: (
            <>
                An <strong>action menu</strong> lists verbs (Edit, Delete, Copy link, Report): rows are{' '}
                <code>MenuButton</code> in the default <code>MenuGroup</code>. A <strong>list menu</strong> lists
                entities or options (wallets, chains, tabs, filters): rows are <code>MenuListItem</code> in{' '}
                <code>&lt;MenuGroup dense&gt;</code>. Do not mix the two row types in one panel.
            </>
        ),
    },
    {
        title: 'MenuListItem always sits in a dense MenuGroup',
        detail: (
            <>
                <code>dense</code> removes the gap between rows and tightens the panel padding. Without it a list menu
                gets 8px gaps between rows. Use the prop; never recreate it with <code>gap-0 py-1</code> in{' '}
                <code>className</code>.
            </>
        ),
    },
    {
        title: 'Rows keep the MenuListItem type and size',
        detail: (
            <>
                Single-line rows are 32px, two-line rows 42px, with a 13px bold title and a 12px secondary line. Pass an{' '}
                <code>icon</code> of 16px (an icon, <code>ChainIcon size=&#123;16&#125;</code> or{' '}
                <code>Avatar size=&#123;16&#125;</code>), the label as <code>title</code>, and the secondary line as{' '}
                <code>description</code>. Do not restyle the title, and do not repeat it in <code>description</code>{' '}
                (for example a wallet whose display name already is its address).
            </>
        ),
    },
    {
        title: 'Single-select: a check mark on the current option',
        detail: (
            <>
                Mark the selected row with{' '}
                <code>
                    trailing=&#123;&lt;CheckIcon className=&quot;size-4 shrink-0 text-highlight&quot; /&gt;&#125;
                </code>
                ; never dim it with <code>opacity-50</code>, which reads as disabled. Clicking the current option only
                closes the menu: call <code>close()</code> and skip <code>onSelected</code>.
            </>
        ),
    },
    {
        title: 'Trailing actions stop the click',
        detail: (
            <>
                A <code>trailing</code> control inside a row, such as <code>CopyTextButton</code>, calls{' '}
                <code>event.stopPropagation()</code> so the row&apos;s own action does not fire too.
            </>
        ),
    },
    {
        title: 'Rows that navigate wrap MenuListItem in the link',
        detail: (
            <>
                Headless <code>MenuItem</code> sets focus on its direct child, so the <code>Link</code> is that child
                and carries <code>className=&quot;block data-[focus]:bg-bg&quot;</code>; <code>MenuListItem</code> goes
                inside it. Every row must show <code>data-[focus]:bg-bg</code> for keyboard users, as{' '}
                <code>MenuButton</code> and <code>MenuListItem</code> already do.
            </>
        ),
    },
    {
        title: 'Size and place the panel on MenuGroup',
        detail: (
            <>
                <code>anchor=&quot;bottom end&quot;</code> is the default; use <code>bottom start</code> under a
                left-aligned trigger and add <code>mt-1</code> for the gap. Set the width with <code>min-w-*</code> and
                cap long lists with <code>max-h-*</code> plus <code>overflow-y-auto</code>, all in{' '}
                <code>MenuGroup</code>&apos;s <code>className</code>.
            </>
        ),
    },
    {
        title: 'Mobile opens a BottomSheet by default',
        detail: (
            <>
                Below the medium breakpoint, <code>MoreActionMenu</code> opens a <code>BottomSheet</code> with{' '}
                <code>{'modal={false}'}</code> and flattens the same <code>MenuGroup</code> / <code>MenuItem</code>{' '}
                children into plain sheet rows (a modal Dialog would inert and scroll-lock the page under a short menu).
                Keep one call site; do not branch on <code>useIsMedium</code> yourself. Pass{' '}
                <code>mobilePresentation=&quot;menu&quot;</code> only when the panel must stay anchored (for example an
                inline @-mention chip).
            </>
        ),
    },
    {
        title: 'A bare glyph trigger keeps a fingertip hit area',
        detail: (
            <>
                When the default trigger is only a small glyph (a 20px icon in a toolbar), pass <code>touchTarget</code>{' '}
                (44×44 below <code>md</code>) or <code>touchTarget=&quot;compact&quot;</code> (32×32, for dense rows
                such as the composer toolbar) and an <code>aria-label</code> in <code>buttonProps</code>. The hit area
                grows through a centred <code>::after</code>; the trigger looks the same.
            </>
        ),
    },
    {
        title: 'Long labels truncate; icons stay visible',
        detail: (
            <>
                <code>MenuButton</code> and <code>MenuListItem</code> keep the leading icon at full size and ellipsize
                the label when the panel is narrow (mobile sheet, capped width). Put the label in a direct{' '}
                <code>span</code> after the icon. Link or custom rows that mimic an action row reuse{' '}
                <code>menuActionRowClassName</code> from <code>@dimensiondev/ui/MenuButton</code> instead of copying
                flex styles by hand.
            </>
        ),
    },
];

const CHAINS = ['All chains', 'Ethereum', 'Base', 'Arbitrum One'];

export function MenuGuidelines() {
    return (
        <>
            <RuleList rules={MENU_RULES} />
            <Section title="Usage">
                <pre className="w-full overflow-x-auto rounded-xl border border-secondaryLine bg-bgModal p-4 font-mono text-xs text-main">
                    {`<MoreActionMenu menuButton={<HeadlessMenuButton>{current.title}</HeadlessMenuButton>}>
    <MenuGroup dense anchor="bottom start" className="mt-1 min-w-44">
        {options.map((option) => (
            <MenuItem key={option.value}>
                {({ close }) => (
                    <MenuListItem
                        title={option.title}
                        trailing={option.value === current.value ? <CheckIcon className="size-4 shrink-0 text-highlight" /> : null}
                        onClick={() => {
                            close();
                            if (option.value !== current.value) onChange(option.value);
                        }}
                    />
                )}
            </MenuItem>
        ))}
    </MenuGroup>
</MoreActionMenu>`}
                </pre>
            </Section>
            <Section title="Do and don't" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <Specimen
                    verdict="do"
                    caption="MenuListItem rows in a dense MenuGroup, check mark on the current option."
                >
                    <div className="flex w-48 flex-col rounded-2xl border border-line bg-primaryBottom py-1.5">
                        {CHAINS.map((chain, index) => (
                            <MenuListItem
                                key={chain}
                                title={chain}
                                trailing={index === 1 ? <CheckIcon className="size-4 shrink-0 text-highlight" /> : null}
                            />
                        ))}
                    </div>
                </Specimen>
                <Specimen
                    verdict="dont"
                    caption="No dense: gaps between rows, and the selection dimmed instead of checked."
                >
                    <div className="flex w-48 flex-col gap-2 rounded-2xl border border-line bg-primaryBottom py-3">
                        {CHAINS.map((chain, index) => (
                            <MenuListItem
                                key={chain}
                                title={chain}
                                className={index === 1 ? 'opacity-50' : undefined}
                            />
                        ))}
                    </div>
                </Specimen>
            </Section>
        </>
    );
}
