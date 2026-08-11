import type { Metadata } from 'next';

import { CATALOG, getCategory } from '#/catalog/registry.js';
import { PageHeading } from '#/components/catalog/PageHeading.js';
import { Link } from '#/esm/Link.js';
import { notFound } from '#/esm/navigation.js';

interface Props {
    params: Promise<{ category: string }>;
}

export function generateStaticParams() {
    return CATALOG.map((category) => ({ category: category.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { category: categorySlug } = await params;
    const category = getCategory(categorySlug);
    if (!category) return {};
    return { title: `${category.label} · Firefly UI` };
}

export default async function CategoryPage({ params }: Props) {
    const { category: categorySlug } = await params;
    const category = getCategory(categorySlug);
    if (!category) notFound();

    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading title={category.label} description={category.description} />
            <ul className="flex flex-col divide-y divide-line rounded-2xl border border-line">
                {category.entries.map((entry) => (
                    <li key={entry.slug} className="group relative">
                        {/* Full-row hit target as a sibling, not an ancestor, of the preview below —
                            example renders (ClickableButton, form inputs, ...) can contain real
                            interactive elements, and nesting those inside an <a> is invalid HTML. */}
                        <Link
                            href={`/${category.slug}/${entry.slug}`}
                            className="absolute inset-0 z-10"
                            aria-label={entry.title}
                        />
                        <div className="pointer-events-none flex flex-col gap-4 p-5 transition-colors group-hover:bg-lightBg sm:flex-row sm:items-center">
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                    <p className="font-medium text-main group-hover:text-fireflyBrand">{entry.title}</p>
                                    {entry.referenceOnly ? (
                                        <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-third">
                                            Reference only
                                        </span>
                                    ) : null}
                                    {entry.examples.length > 1 ? (
                                        <span className="shrink-0 rounded-full bg-thirdMain px-2 py-0.5 text-[10px] font-semibold text-third">
                                            {entry.examples.length} examples
                                        </span>
                                    ) : null}
                                </div>
                                <p className="mt-1 line-clamp-2 text-sm text-second">{entry.description}</p>
                            </div>
                            <div className="flex h-20 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-bg p-3 sm:w-64">
                                <div className="flex max-h-full w-full scale-90 flex-wrap items-center justify-center gap-2 overflow-hidden">
                                    {entry.examples[0]?.render}
                                </div>
                            </div>
                        </div>
                    </li>
                ))}
            </ul>
        </main>
    );
}
