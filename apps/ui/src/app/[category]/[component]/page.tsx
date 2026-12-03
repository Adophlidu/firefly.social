import { cn } from '@dimensiondev/utils/cn';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation.js';

import { COMPONENT_ACCESSIBILITY } from '#/catalog/component-accessibility.js';
import { COMPONENT_ANATOMY } from '#/catalog/component-anatomy.js';
import { COMPONENT_GUIDELINES } from '#/catalog/component-guidelines.js';
import { COMPONENT_PROPS } from '#/catalog/component-props.js';
import { GUIDELINE_BODIES } from '#/catalog/guideline-bodies.js';
import { MERGED_GUIDELINES } from '#/catalog/merged-guidelines.js';
import { FLAT_CATALOG, getAdjacentEntries, getCategory, getEntry, getFlatEntry } from '#/catalog/registry.js';
import { AccessibilitySection } from '#/components/chrome/AccessibilitySection.js';
import { AnatomySection } from '#/components/chrome/AnatomySection.js';
import { Breadcrumb } from '#/components/chrome/Breadcrumb.js';
import { ComponentFooterNav } from '#/components/chrome/ComponentFooterNav.js';
import { ExampleCard } from '#/components/chrome/ExampleCard.js';
import { PropsTable } from '#/components/chrome/PropsTable.js';
import { Link } from '#/esm/Link.js';
import { resolveUsage } from '#/helpers/demoSource.js';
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
        entry.examples.map(async (example) => {
            const usage = await resolveUsage(example.usage);
            return { ...example, usage, usageHtml: await highlightCode(usage) };
        }),
    );

    const guideline = COMPONENT_GUIDELINES[componentSlug];
    const props = COMPONENT_PROPS[componentSlug];
    // The component page that owns a merged guideline renders it; the others link to that page.
    const guidelineBody =
        guideline && MERGED_GUIDELINES[guideline.slug]?.component === componentSlug
            ? GUIDELINE_BODIES[guideline.slug]
            : undefined;
    const anatomy = COMPONENT_ANATOMY[componentSlug];
    const accessibility = COMPONENT_ACCESSIBILITY[componentSlug];

    return (
        <main className={cn('mx-auto px-6 py-16', guidelineBody ? 'max-w-5xl' : 'max-w-3xl')}>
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

            {guideline ? (
                <div className="mt-4">
                    <Link
                        href={guideline.href}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-fireflyBrand hover:underline"
                    >
                        Guidelines: {guideline.title}
                        <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M13 7l5 5m0 0l-5 5m5-5H6"
                            />
                        </svg>
                    </Link>
                </div>
            ) : null}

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

            {anatomy ? <AnatomySection anatomy={anatomy} /> : null}

            {props ? <PropsTable props={props} /> : null}

            {accessibility ? <AccessibilitySection accessibility={accessibility} /> : null}

            {guidelineBody ? (
                <section id="guidelines" className="mt-14 scroll-mt-20">
                    <h2 className="mb-6 text-2xl font-bold text-main">Guidelines</h2>
                    <guidelineBody.Body />
                </section>
            ) : null}

            <ComponentFooterNav prev={prev} next={next} />
        </main>
    );
}
