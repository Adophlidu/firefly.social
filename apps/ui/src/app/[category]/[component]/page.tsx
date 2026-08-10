import type { Metadata } from 'next';

import { FLAT_CATALOG, getAdjacentEntries, getCategory, getEntry } from '#/catalog/registry.js';
import { Breadcrumb } from '#/components/catalog/Breadcrumb.js';
import { ComponentFooterNav } from '#/components/catalog/ComponentFooterNav.js';
import { UsageCode } from '#/components/catalog/UsageCode.js';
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
    const usageHtml = await highlightCode(entry.usage);

    return (
        <main className="mx-auto max-w-3xl px-6 py-16">
            <Breadcrumb categoryLabel={category.label} categorySlug={category.slug} title={entry.title} />

            <h1 className="mt-4 text-3xl font-bold">{entry.title}</h1>
            <p className="mt-2 text-second">{entry.description}</p>

            <div className="mt-10 flex flex-wrap items-start gap-4 rounded-2xl border border-line bg-bg p-8">
                {entry.render}
            </div>

            <h2 className="mb-3 mt-12 text-sm font-semibold uppercase tracking-wide text-third">Usage</h2>
            <UsageCode code={entry.usage} html={usageHtml} />

            <ComponentFooterNav prev={prev} next={next} />
        </main>
    );
}
