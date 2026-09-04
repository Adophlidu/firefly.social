import { XCircleIcon } from '@heroicons/react/24/outline';
import { XCircleIcon as XCircleSolidIcon } from '@heroicons/react/24/solid';

import { IconGridDemo } from '#/app/iconography/IconGridDemo.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

const RULES: ReadonlyArray<{ title: string; body: string }> = [
    {
        title: 'Fixed 24×24 viewBox',
        body: 'Author every glyph on a 0 0 24 24 canvas. Keep the viewBox on the <svg> even when the artwork is square and edge-to-edge — dropping it makes the icon scale unpredictably.',
    },
    {
        title: 'Optically centred',
        body: 'The glyph sits in the middle of the canvas by eye, not by bounding box. Circular marks (x-circle, check-circle) share one centre and one outer diameter so they line up when stacked or swapped.',
    },
    {
        title: 'currentColor only',
        body: 'Fills and strokes are currentColor. No baked hex, no hard-coded black. Colour comes from the parent text colour, so one icon works in both themes.',
    },
    {
        title: 'Light / dark variants must match',
        body: 'When an icon ships a -light and -dark pair, the two must be the same glyph at the same position and size — only the palette differs. A drifted pair (e.g. x-circle-light vs x-circle-dark) reads as a layout jump when the theme flips.',
    },
    {
        title: 'Size with size-*',
        body: 'Consumers set the box with a Tailwind size-* utility (size-4 / size-5 / size-6). The SVG itself carries width/height 100% or 1em — never a fixed pixel size.',
    },
];

export default function IconographyPage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Iconography"
                description="Conventions for icon artwork in @dimensiondev/ui — there's no token file for this, it's authoring rules. The reference glyph below is a stand-in; the real Firefly icon set lives under Foundation › Media & Icons."
            />

            <Section
                title="Sizing"
                description="The same glyph at the three sizes the product uses, on an 8px grid. Only the size-* box changes — the artwork is untouched."
                contentClassName="flex flex-wrap items-start justify-center gap-6"
            >
                <IconGridDemo label="size-4 · 16px">
                    <XCircleIcon className="size-4" />
                </IconGridDemo>
                <IconGridDemo label="size-5 · 20px">
                    <XCircleIcon className="size-5" />
                </IconGridDemo>
                <IconGridDemo label="size-6 · 24px">
                    <XCircleIcon className="size-6" />
                </IconGridDemo>
            </Section>

            <Section
                title="currentColor"
                description="Both icons inherit their colour from the wrapper's text colour — no fill attribute in the markup."
                contentClassName="flex flex-wrap items-center justify-center gap-8"
            >
                <div className="flex flex-col items-center gap-2 text-second">
                    <XCircleIcon className="size-8" />
                    <p className="text-[10px] text-third">outline · text-second</p>
                </div>
                <div className="flex flex-col items-center gap-2 text-danger">
                    <XCircleSolidIcon className="size-8" />
                    <p className="text-[10px] text-third">solid · text-danger</p>
                </div>
                <div className="flex flex-col items-center gap-2 text-fireflyBrand">
                    <XCircleIcon className="size-8" />
                    <p className="text-[10px] text-third">outline · text-fireflyBrand</p>
                </div>
            </Section>

            <Section title="Rules" description="" contentClassName="flex flex-col gap-4">
                {RULES.map((rule) => (
                    <div key={rule.title} className="border-b border-secondaryLine pb-4 last:border-b-0 last:pb-0">
                        <p className="text-sm font-semibold text-main">{rule.title}</p>
                        <p className="mt-1 text-xs text-second">{rule.body}</p>
                    </div>
                ))}
            </Section>
        </main>
    );
}
