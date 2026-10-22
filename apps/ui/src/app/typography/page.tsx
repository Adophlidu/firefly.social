import { cn } from '@dimensiondev/utils/cn';

import { TypeScaleRow } from '#/app/typography/TypeScaleRow.js';
import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Section } from '#/components/chrome/Section.js';

const WEIGHTS: ReadonlyArray<{ className: string; name: string; value: string; usage: string }> = [
    { className: 'font-normal', name: 'normal', value: '400', usage: 'Body copy, list rows.' },
    { className: 'font-medium', name: 'medium', value: '500', usage: 'Emphasised labels, active nav.' },
    { className: 'font-semibold', name: 'semibold', value: '600', usage: 'Card titles, section headers.' },
    { className: 'font-bold', name: 'bold', value: '700', usage: 'Page headings, numeric display.' },
];

export default function TypographyPage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Typography"
                description="The size / weight / leading scale used inside the Firefly product UI — Tailwind's default steps plus the Firefly sizes in @dimensiondev/design (text-micro, text-caption, text-small, text-medium). Distinct from Fonts, which documents the .ttf faces bundled for Open Graph rendering. Firefly's UI itself runs on the system font stack + Inter (var(--font-inter))."
            />

            <Section
                title="Type scale"
                description="Tailwind's default font-size steps, plus four Firefly sizes from packages/design/tailwind/theme.cjs. Those tokens set font-size only, so line-height still comes from leading-* or the parent. text-micro (10px) and text-caption (11px) sit under text-xs; text-small (13px) sits between text-xs and text-sm; text-medium (15px) sits between text-sm and text-base."
                contentClassName="flex flex-col"
            >
                <TypeScaleRow
                    className="text-micro"
                    size="0.625rem"
                    lineHeight="inherited"
                    usage="Tiny meta, chart ticks, catalog labels."
                />
                <TypeScaleRow
                    className="text-caption"
                    size="0.6875rem"
                    lineHeight="inherited"
                    usage="Compact labels under text-xs."
                />
                <TypeScaleRow className="text-xs" size="0.75rem" lineHeight="1rem" usage="Meta, captions, badges." />
                <TypeScaleRow
                    className="text-small"
                    size="0.8125rem"
                    lineHeight="inherited"
                    usage="Dense secondary text."
                />
                <TypeScaleRow className="text-sm" size="0.875rem" lineHeight="1.25rem" usage="Secondary body, nav." />
                <TypeScaleRow
                    className="text-medium"
                    size="0.9375rem"
                    lineHeight="inherited"
                    usage="Firefly custom — dense body."
                />
                <TypeScaleRow className="text-base" size="1rem" lineHeight="1.5rem" usage="Default body copy." />
                <TypeScaleRow className="text-lg" size="1.125rem" lineHeight="1.75rem" usage="Card / section titles." />
                <TypeScaleRow className="text-xl" size="1.25rem" lineHeight="1.75rem" usage="Prominent headings." />
                <TypeScaleRow className="text-2xl" size="1.5rem" lineHeight="2rem" usage="Modal / feature titles." />
                <TypeScaleRow className="text-3xl" size="1.875rem" lineHeight="2.25rem" usage="Page titles (h1)." />
            </Section>

            <Section
                title="Weights"
                description="Tailwind defaults. font-weight also carries a Firefly custom keyword `inherit` (font-weight: inherit) for spans that must not reset their parent's weight."
                contentClassName="grid gap-4 sm:grid-cols-2"
            >
                {WEIGHTS.map((weight) => (
                    <div key={weight.className} className="rounded-2xl border border-secondaryLine p-4">
                        <p className={cn('text-xl text-main', weight.className)}>The quick brown fox</p>
                        <div className="mt-2 flex items-baseline justify-between">
                            <p className="font-mono text-xs text-second">{weight.className}</p>
                            <span className="font-mono text-micro text-third">{weight.value}</span>
                        </div>
                        <p className="mt-1 text-xs text-second">{weight.usage}</p>
                    </div>
                ))}
            </Section>
        </main>
    );
}
