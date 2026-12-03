import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Badge } from '@dimensiondev/ui/Badge';
import { FilterChip } from '@dimensiondev/ui/FilterChips';

import { type GuidelineRule, RuleList, Specimen } from '#/app/guidelines/RuleList.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

const RULES: readonly GuidelineRule[] = [
    {
        title: 'Call sites use packages/ui components and their variants/props only',
        detail: (
            <>
                Import <code>ActionButton</code>, <code>Badge</code>, <code>FilterChip</code> and the rest from{' '}
                <code>@dimensiondev/ui</code>. Do not hardcode appearance at the call site: no <code>bg-*</code>/
                <code>text-*</code> colour utilities, hex values, ring/shadow, or size/radius overrides for look, and no
                private class constants or helpers in <code>apps/*</code>. Layout-only classes (<code>flex</code>,{' '}
                <code>gap</code>, margin, width in a layout) are fine.
            </>
        ),
    },
    {
        title: 'Fix look and a11y in the standard component or the token',
        detail: (
            <>
                When contrast, target size, focus or any other look is wrong, change the component in{' '}
                <code>packages/ui</code> or the design token so every usage inherits the fix. Do not override at the
                call site.
            </>
        ),
    },
    {
        title: 'Missing piece? Add it to packages/ui in the same PR',
        detail: (
            <>
                Add a variant, prop or component in <code>packages/ui</code>, export it in{' '}
                <code>packages/ui/package.json</code> (check the <code>.ts</code> vs <code>.tsx</code> export mapping —
                the <code>./*</code> wildcard maps to <code>.tsx</code>; <code>.ts</code> modules need an explicit
                export), and in the same PR add an <code>apps/ui</code> catalog entry under{' '}
                <code>apps/ui/src/catalog/entries/...</code>, a guidelines specimen, and a{' '}
                <code>component-guidelines.ts</code> mapping.
            </>
        ),
    },
    {
        title: 'Catalog and guidelines are the source of truth',
        detail: (
            <>
                Use the live catalog at <code>/ui</code> and the rules at <code>/ui/guidelines</code> for the configured
                look. Prefer a documented variant over inventing a one-off style in an app.
            </>
        ),
    },
];

export default function UsingComponentsGuidelinePage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Using components"
                description="Every app call site uses @dimensiondev/ui. Appearance lives in the standard component or the token — never in a one-off class at the call site."
            />
            <RuleList rules={RULES} />
            <Section title="Do and don't" contentClassName="grid w-full grid-cols-1 gap-6 sm:grid-cols-2">
                <Specimen verdict="do" caption="ActionButton with a documented variant and a layout-only className.">
                    <div className="flex w-full flex-col gap-3">
                        <ActionButton variant="secondary" className="w-auto flex-none">
                            Cancel
                        </ActionButton>
                        <pre className="w-full overflow-x-auto text-left font-mono text-xs text-main">{`<ActionButton variant="secondary" className="w-auto flex-none">
  Cancel
</ActionButton>`}</pre>
                    </div>
                </Specimen>
                <Specimen verdict="dont" caption="Hardcoded colours, radius and height on a bare button.">
                    <div className="flex w-full flex-col gap-3">
                        <button
                            type="button"
                            className="h-9 rounded-lg bg-[#9250ff] px-4 text-sm font-bold text-white shadow-md"
                        >
                            Cancel
                        </button>
                        <pre className="w-full overflow-x-auto text-left font-mono text-xs text-main">{`<button className="h-9 rounded-lg bg-[#9250ff] text-white shadow-md">
  Cancel
</button>`}</pre>
                    </div>
                </Specimen>
                <Specimen verdict="do" caption="Badge and FilterChip through their props.">
                    <div className="flex w-full flex-col gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="success">Live</Badge>
                            <FilterChip selected>All</FilterChip>
                            <FilterChip selected={false}>Following</FilterChip>
                        </div>
                        <pre className="w-full overflow-x-auto text-left font-mono text-xs text-main">{`<Badge tone="success">Live</Badge>
<FilterChip selected>All</FilterChip>`}</pre>
                    </div>
                </Specimen>
                <Specimen verdict="dont" caption="Call-site colour overrides or a private chip class helper.">
                    <div className="flex w-full flex-col gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-success/10 px-1.5 text-xs text-success">Live</span>
                            <button type="button" className="h-8 rounded-md bg-highlight px-3 text-base text-white">
                                All
                            </button>
                        </div>
                        <pre className="w-full overflow-x-auto text-left font-mono text-xs text-main">{`<Badge className="bg-success/10 text-success">Live</Badge>
<button className={CHIP_SELECTED}>All</button>`}</pre>
                    </div>
                </Specimen>
            </Section>
        </main>
    );
}
