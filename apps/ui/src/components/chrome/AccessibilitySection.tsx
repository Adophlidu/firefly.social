import type { ComponentAccessibility } from '#/catalog/component-accessibility.js';
import { InlineCode } from '#/components/chrome/InlineCode.js';

const GROUPS: ReadonlyArray<{ key: keyof ComponentAccessibility; label: string }> = [
    { key: 'keyboard', label: 'Keyboard' },
    { key: 'focus', label: 'Focus' },
    { key: 'aria', label: 'ARIA' },
    { key: 'motion', label: 'Reduced motion' },
];

export function AccessibilitySection({ accessibility }: { accessibility: ComponentAccessibility }) {
    return (
        <section id="accessibility" className="mt-14 scroll-mt-20">
            <h2 className="mb-4 text-lg font-semibold text-main">Accessibility</h2>
            <div className="grid gap-6 rounded-2xl border border-secondaryLine p-6">
                {GROUPS.map(({ key, label }) => (
                    <div key={key}>
                        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-third">{label}</h3>
                        <ul className="list-disc space-y-1.5 pl-5 text-sm text-second marker:text-third">
                            {accessibility[key].map((item) => (
                                <li key={item}>
                                    <InlineCode text={item} />
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </section>
    );
}
