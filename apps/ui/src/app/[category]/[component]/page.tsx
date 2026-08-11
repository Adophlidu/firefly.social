import type { Metadata } from 'next';

import { FLAT_CATALOG, getAdjacentEntries, getCategory, getEntry } from '#/catalog/registry.js';
import { Breadcrumb } from '#/components/catalog/Breadcrumb.js';
import { ComponentFooterNav } from '#/components/catalog/ComponentFooterNav.js';
import { ExampleCard } from '#/components/catalog/ExampleCard.js';
import { notFound } from '#/esm/navigation.js';
import { highlightCode } from '#/helpers/highlightCode.js';

interface Props {
    params: Promise<{ category: string; component: string }>;
}

export function generateStaticParams() {
    return FLAT_CATALOG.map((entry) => ({ category: entry.category, component: entry.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { category, component } = await params;
    const entry = getEntry(category, component);
    if (!entry) return {};
    return { title: `${entry.title} · Firefly UI` };
}

export default async function ComponentPage({ params }: Props) {
    const { category: categorySlug, component: componentSlug } = await params;
    const category = getCategory(categorySlug);
    const entry = category ? getEntry(categorySlug, componentSlug) : undefined;

    if (!category || !entry) notFound();

    const { prev, next } = getAdjacentEntries(categorySlug, componentSlug);
    const examplesWithHtml = await Promise.all(
        entry.examples.map(async (example) => ({ ...example, usageHtml: await highlightCode(example.usage) })),
    );

    return (
        <main className="mx-auto max-w-3xl px-6 py-16">
            <Breadcrumb categoryLabel={category.label} categorySlug={category.slug} title={entry.title} />

            <div className="mt-4 flex items-center gap-2">
                <h1 className="text-3xl font-bold">{entry.title}</h1>
                {entry.referenceOnly ? (
                    <span className="shrink-0 rounded-full border border-line px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-third">
                        Reference only
                    </span>
                ) : null}
            </div>
            <p className="mt-2 text-second">{entry.description}</p>

            {examplesWithHtml.map((example, index) => (
                <ExampleCard
                    key={index}
                    label={example.label}
                    description={example.description}
                    render={example.render}
                    usageCode={example.usage}
                    usageHtml={example.usageHtml}
                />
            ))}

            <ComponentFooterNav prev={prev} next={next} />
        </main>
    );
}
