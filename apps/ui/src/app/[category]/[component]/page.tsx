import type { Metadata } from 'next';
import { notFound } from 'next/navigation.js';

import { FLAT_CATALOG, getAdjacentEntries, getCategory, getEntry, getFlatEntry } from '#/catalog/registry.js';
import { Breadcrumb } from '#/components/chrome/Breadcrumb.js';
import { ComponentFooterNav } from '#/components/chrome/ComponentFooterNav.js';
import { ExampleCard } from '#/components/chrome/ExampleCard.js';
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
    const flat = getFlatEntry(categorySlug, componentSlug);
    const group = flat?.groupSlug ? category.groups?.find((item) => item.slug === flat.groupSlug) : undefined;
    const groupHref = group?.entries[0] ? `/${category.slug}/${group.entries[0].slug}` : undefined;
    const examplesWithHtml = await Promise.all(
        entry.examples.map(async (example) => ({ ...example, usageHtml: await highlightCode(example.usage) })),
    );

    return (
        <main className="mx-auto max-w-3xl px-6 py-16">
            <Breadcrumb
                categoryLabel={category.label}
                categorySlug={category.slug}
                title={entry.title}
                groupLabel={flat?.groupLabel}
                groupHref={groupHref}
            />

            <div className="mt-4 flex items-center gap-2">
                <h1 className="text-3xl font-bold">{entry.title}</h1>
                {entry.referenceOnly ? (
                    <span className="shrink-0 rounded-full border border-secondaryLine px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-third">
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
