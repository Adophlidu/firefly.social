import type { ComponentAnatomy } from '#/catalog/component-anatomy.js';
import { InlineCode } from '#/components/chrome/InlineCode.js';
import { UsageCode } from '#/components/chrome/UsageCode.js';
import { highlightCode } from '#/helpers/highlightCode.js';

export async function AnatomySection({ anatomy }: { anatomy: ComponentAnatomy }) {
    const html = await highlightCode(anatomy.code);

    return (
        <section id="anatomy" className="mt-14 scroll-mt-20">
            <h2 className="mb-2 text-lg font-semibold text-main">Anatomy</h2>
            {anatomy.description ? (
                <p className="mb-4 text-sm text-second">
                    <InlineCode text={anatomy.description} />
                </p>
            ) : null}
            <ul className="mb-5 grid gap-2 text-sm">
                {anatomy.parts.map((part) => (
                    <li key={part.name} className="grid grid-cols-[minmax(0,14rem)_1fr] gap-x-4 max-sm:grid-cols-1">
                        <code className="font-mono font-medium text-main">{part.name}</code>
                        <span className="text-second">
                            <InlineCode text={part.description} />
                        </span>
                    </li>
                ))}
            </ul>
            <UsageCode code={anatomy.code} html={html} />
        </section>
    );
}
