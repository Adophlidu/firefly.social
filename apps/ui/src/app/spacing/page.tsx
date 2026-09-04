import { SpaceRow } from '#/app/spacing/SpaceRow.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

// Tailwind's default spacing scale — apps/web/tailwind.config.cjs adds no custom steps.
const STEPS: ReadonlyArray<{ step: string; rem: number }> = [
    { step: '0.5', rem: 0.125 },
    { step: '1', rem: 0.25 },
    { step: '1.5', rem: 0.375 },
    { step: '2', rem: 0.5 },
    { step: '2.5', rem: 0.625 },
    { step: '3', rem: 0.75 },
    { step: '4', rem: 1 },
    { step: '5', rem: 1.25 },
    { step: '6', rem: 1.5 },
    { step: '8', rem: 2 },
    { step: '10', rem: 2.5 },
    { step: '12', rem: 3 },
    { step: '16', rem: 4 },
    { step: '20', rem: 5 },
    { step: '24', rem: 6 },
];

const SAFE_AREA: ReadonlyArray<{ util: string; desc: string }> = [
    { util: 'p-safe', desc: 'Pad all four sides by the matching env(safe-area-inset-*).' },
    { util: 'px-safe / py-safe', desc: 'Axis-only safe-area padding.' },
    { util: 'pt-safe / pr-safe / pb-safe / pl-safe', desc: 'One edge — pb-safe is the common one (home indicator).' },
    { util: 'm-safe / mx-safe / …', desc: 'Same set, as margin.' },
    { util: 'pb-safe-offset-4', desc: 'Safe inset plus an extra spacing step (here 4 = 1rem).' },
];

export default function SpacingPage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Spacing"
                description="Firefly uses Tailwind's stock spacing scale unchanged (0.25rem / 4px base) for padding, margin, gap, width, and height. No custom steps are defined in apps/web/tailwind.config.cjs. On top of it, the tailwindcss-safe-area plugin adds env(safe-area-inset-*) utilities for notch / home-indicator insets."
            />

            <Section
                title="Scale"
                description="A representative slice. The full scale runs 0, px, 0.5 … 96 — every step is 4px × its number (2 = 8px, 6 = 24px)."
                contentClassName="flex flex-col"
            >
                {STEPS.map((entry) => (
                    <SpaceRow key={entry.step} step={entry.step} rem={entry.rem} />
                ))}
            </Section>

            <Section
                title="Safe area"
                description="From tailwindcss-safe-area (registered in tailwind.config.cjs plugins). Use on fixed / sticky bars that reach a screen edge on iOS."
                contentClassName="flex flex-col"
            >
                <div className="flex flex-col gap-2">
                    {SAFE_AREA.map((entry) => (
                        <div
                            key={entry.util}
                            className="flex flex-col gap-0.5 border-b border-secondaryLine py-2 last:border-b-0 sm:flex-row sm:gap-6"
                        >
                            <p className="shrink-0 font-mono text-xs text-main sm:w-64">{entry.util}</p>
                            <p className="text-xs text-second">{entry.desc}</p>
                        </div>
                    ))}
                </div>
            </Section>
        </main>
    );
}
