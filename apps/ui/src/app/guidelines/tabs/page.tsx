import { type GuidelineRule, RuleList, Specimen } from '#/app/guidelines/RuleList.js';
import { SegmentedSpecimen, UnderlineSpecimen } from '#/app/guidelines/tabs/TabsSpecimens.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

const RULES: readonly GuidelineRule[] = [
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
                Peer filters such as a time range use <code>Tabs variant=&quot;solid&quot;</code>; a short pill switcher
                uses <code>variant=&quot;subtle&quot;</code>. Do not build another tab strip.
            </>
        ),
    },
];

export default function TabsGuidelinePage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Tabs"
                description="One underline tab bar, one segmented control, one pill switcher. Live components: /ui/navigation/underline-tabs and /ui/navigation/tabs."
            />
            <RuleList rules={RULES} />
            <Section title="The three looks" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <Specimen verdict="do" caption="UnderlineTabs, branded: page and content navigation.">
                    <UnderlineSpecimen branded />
                </Specimen>
                <Specimen verdict="do" caption="UnderlineTabs, branded={false}: the neutral tone used in apps/wallet.">
                    <UnderlineSpecimen branded={false} />
                </Specimen>
                <Specimen verdict="do" caption='Tabs variant="solid": a segmented control for peer filters.'>
                    <SegmentedSpecimen variant="solid" />
                </Specimen>
                <Specimen verdict="do" caption='Tabs variant="subtle": a pill switcher.'>
                    <SegmentedSpecimen variant="subtle" />
                </Specimen>
            </Section>
        </main>
    );
}
