import { BreakpointRow } from '#/app/breakpoints/BreakpointRow.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

const SCALE_MAX = 1280;

export default function BreakpointsPage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Breakpoints"
                description="theme.screens in apps/web/tailwind.config.cjs. Only three, and the values are Firefly's own — not Tailwind's defaults. md (619px) is the phone / desktop divide: below it the product renders its mobile layout. The same three values are duplicated in packages/hooks/src/useMediaQuery.ts and must be kept in sync (there's a comment in the config saying so)."
            />

            <Section
                title="Screens"
                description="Mobile-first: unprefixed styles apply from 0px up; each prefix is a min-width floor."
                contentClassName="flex flex-col"
            >
                <BreakpointRow
                    prefix="(base)"
                    minWidth={0}
                    scaleMax={SCALE_MAX}
                    label="0 – 319px"
                    usage="Smallest phones. All unprefixed utilities."
                />
                <BreakpointRow
                    prefix="sm"
                    minWidth={320}
                    scaleMax={SCALE_MAX}
                    label="phones"
                    usage="Standard phone width and up."
                />
                <BreakpointRow
                    prefix="md"
                    minWidth={619}
                    scaleMax={SCALE_MAX}
                    label="tablet / desktop"
                    usage="The mobile ↔ desktop switch. Drives the sidebar, multi-column layouts, and useIsSmall()."
                />
                <BreakpointRow
                    prefix="lg"
                    minWidth={1280}
                    scaleMax={SCALE_MAX}
                    label="wide desktop"
                    usage="Widest layout — three-column feed, expanded rails."
                />
            </Section>

            <Section title="Notes" description="" contentClassName="flex flex-col gap-3 text-sm text-second">
                <p>
                    <span className="text-main">Keep in sync.</span> Any change here must also land in{' '}
                    <span className="font-mono text-xs">packages/hooks/src/useMediaQuery.ts</span>, which hard-codes the
                    same pixel values for JS-side matchMedia checks.
                </p>
                <p>
                    <span className="text-main">This catalog&apos;s mobile preview.</span> The device-frame toggle in
                    the header renders example cards inside a 390px viewport — below md, so components show their mobile
                    layout.
                </p>
            </Section>
        </main>
    );
}
