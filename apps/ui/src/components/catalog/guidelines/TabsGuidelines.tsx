import { type GuidelineRule, RuleList, Specimen } from '#/app/guidelines/RuleList.js';
import {
    FilterChipSpecimen,
    HandRolledUnderlineSpecimen,
    SegmentedSpecimen,
    UnderlineSpecimen,
} from '#/components/catalog/guidelines/TabsSpecimens.js';
import { Section } from '#/components/chrome/Section.js';

export const TABS_RULES: readonly GuidelineRule[] = [
    {
        title: 'Underline tabs are UnderlineTabs',
        detail: (
            <>
                Navigation between views or sub-pages uses <code>UnderlineTabs</code> with <code>UnderlineTab</code>{' '}
                items (a button, or a link through <code>component</code>). Scroll arrows appear on their own when the
                strip overflows. Elements that cannot be an item, such as <code>TabBarItem</code>, take{' '}
                <code>getUnderlineTabClassName</code>.
            </>
        ),
    },
    {
        title: 'branded decides the active color',
        detail: (
            <>
                <code>branded</code> (default) colors the active tab with the brand highlight.{' '}
                <code>branded=&#123;false&#125;</code> uses the main text color, as apps/wallet does throughout. Pick
                one per app surface.
            </>
        ),
    },
    {
        title: 'Two sizes, and sticky only at page level',
        detail: (
            <>
                <code>size=&quot;lg&quot;</code> for page navigation under the header (sticky by default);{' '}
                <code>size=&quot;md&quot;</code> with <code>sticky=&#123;false&#125;</code> for tabs inside content.
            </>
        ),
    },
    {
        title: 'Segmented control and pills are Tabs',
        detail: (
            <>
                Peer filters such as a time range use <code>Tabs variant=&quot;solid&quot;</code>; a short bordered pill
                switcher uses <code>variant=&quot;subtle&quot;</code>; a filled pill switcher (solid selected pill, no
                track) uses <code>variant=&quot;filled&quot;</code> — Profile assets; token category tabs plus the token
                sub-filters (Holders / Transactions / Feeds); and the prediction/sport event info tabs (
                <code>PredictionBaseInfoTabs</code>). Do not build another tab strip.
            </>
        ),
    },
    {
        title: 'Filled is the solid selected pill',
        detail: (
            <>
                <code>variant=&quot;filled&quot;</code> is for short category strips where the active item is a solid
                pill and inactive items stay quiet — Profile assets; token category tabs plus the token sub-filters
                (Holders / Transactions / Feeds); and the prediction/sport event info tabs (
                <code>PredictionBaseInfoTabs</code>). Prefer it over hand-rolled rounded pills or overrides on{' '}
                <code>UnderlineTabs</code>.
            </>
        ),
    },
    {
        title: 'A tab bar with ARIA tab semantics is TabBar',
        detail: (
            <>
                When the strip needs <code>role=&quot;tab&quot;</code> and arrow-key focus, as the Perps account tabs
                do, build it from <code>TabBar</code> and give each <code>TabBarItem</code>{' '}
                <code>getUnderlineTabClassName(&#123; active: &apos;data-state&apos; &#125;)</code>.
            </>
        ),
    },
    {
        title: 'What is not a tab strip',
        detail: (
            <>
                Two looks stay outside these components. <code>FilterChip</code> / <code>FilterChips</code>, filled with
                the highlight color when selected, narrow the content below: the search prediction status and the
                bracket rounds. They are toggle buttons with <code>aria-pressed</code>, not navigation. An icon switch,
                two icon-only squares that pick an alternative inside a form, follows its Figma frame: the signup QR app
                picker. Anything else that switches views is one of the looks above.
            </>
        ),
    },
];

export function TabsGuidelines() {
    return (
        <>
            <RuleList rules={TABS_RULES} />
            <Section title="The looks" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <Specimen verdict="do" caption="UnderlineTabs, branded: page and content navigation.">
                    <UnderlineSpecimen branded />
                </Specimen>
                <Specimen verdict="do" caption="UnderlineTabs, branded={false}: the neutral tone used in apps/wallet.">
                    <UnderlineSpecimen branded={false} />
                </Specimen>
                <Specimen verdict="do" caption='Tabs variant="solid": a segmented control for peer filters.'>
                    <SegmentedSpecimen variant="solid" />
                </Specimen>
                <Specimen verdict="do" caption='Tabs variant="subtle": a bordered pill switcher.'>
                    <SegmentedSpecimen variant="subtle" />
                </Specimen>
                <Specimen
                    verdict="do"
                    caption='Tabs variant="filled": solid selected pill, no track (Profile assets; token categories + Holders / Transactions / Feeds; PredictionBaseInfoTabs). Internal gap-1.5 spaces icon/suffix children.'
                >
                    <SegmentedSpecimen variant="filled" withSuffix />
                </Specimen>
            </Section>
            <Section title="What is not a tab strip" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <Specimen verdict="do" caption="FilterChip (md): toggle buttons that narrow the list below.">
                    <FilterChipSpecimen />
                </Specimen>
                <Specimen verdict="do" caption='FilterChip size="sm": compact chips.'>
                    <FilterChipSpecimen size="sm" />
                </Specimen>
                <Specimen
                    verdict="do"
                    caption='FilterChip size="source": HomeTab, SourceNav, TokenSwitcher, CommunityTypeTab (HomeTab adds touchTarget).'
                >
                    <FilterChipSpecimen size="source" />
                </Specimen>
                <Specimen verdict="do" caption='FilterChip size="category": PredictionSourceNav.'>
                    <FilterChipSpecimen size="category" />
                </Specimen>
                <Specimen verdict="do" caption='FilterChip size="token": SearchTokenResults.'>
                    <FilterChipSpecimen size="token" />
                </Specimen>
                <Specimen verdict="do" caption='FilterChip shape="pill": 28px fully-rounded chip.'>
                    <FilterChipSpecimen shape="pill" />
                </Specimen>
                <Specimen verdict="dont" caption="A hand-rolled underline row: use UnderlineTabs.">
                    <HandRolledUnderlineSpecimen />
                </Specimen>
            </Section>
        </>
    );
}
