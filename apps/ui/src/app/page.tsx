import { CATALOG, CATALOG_SECTIONS, countCategoryEntries, getCategoriesBySection } from '#/catalog/registry.js';
import type { CatalogCategory } from '#/catalog/types.js';
import { Link } from '#/esm/Link.js';

const totalEntries = CATALOG.reduce((sum, category) => sum + countCategoryEntries(category), 0);

interface CategoryCard {
    name: string;
    href: string;
    description: string;
    count: number | null;
}

const DESIGN_CARDS: readonly CategoryCard[] = [
    { name: 'Colors', href: '/colors', description: 'Theme tokens used across the Firefly product.', count: null },
    {
        name: 'Typography',
        href: '/typography',
        description: 'In-product type scale, weights, and leading.',
        count: null,
    },
    {
        name: 'Fonts',
        href: '/fonts',
        description: 'Typefaces bundled for Open Graph / share-image rendering.',
        count: null,
    },
    { name: 'Spacing', href: '/spacing', description: 'Tailwind spacing scale plus safe-area utilities.', count: null },
    { name: 'Elevation', href: '/elevation', description: 'Every named box-shadow, grouped by intent.', count: null },
    {
        name: 'Breakpoints',
        href: '/breakpoints',
        description: 'The three custom screen widths and the md phone/desktop line.',
        count: null,
    },
    {
        name: 'Layering',
        href: '/layering',
        description: 'The named z-index steps and their stacking order.',
        count: null,
    },
    { name: 'Iconography', href: '/iconography', description: 'Authoring rules for icon artwork.', count: null },
];

function toCard(category: CatalogCategory): CategoryCard {
    return {
        name: category.label,
        href: `/${category.slug}/${category.entries[0].slug}`,
        description: category.description,
        count: countCategoryEntries(category),
    };
}

const SECTIONS = CATALOG_SECTIONS.map((section) => ({
    ...section,
    cards: [...(section.id === 'design' ? DESIGN_CARDS : []), ...getCategoriesBySection(section.id).map(toCard)],
}));

export default function HomePage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <h1 className="text-3xl font-bold">Firefly UI</h1>
            <p className="mt-2 max-w-2xl text-second">
                Live documentation for {totalEntries} reusable, presentational components from{' '}
                <span className="text-main">@dimensiondev/ui</span>, the shared component package behind the Firefly
                product.
            </p>

            {SECTIONS.map((section) => (
                <section key={section.id} className="mt-12">
                    <h2 className="text-xs font-semibold uppercase tracking-wide text-third">{section.label}</h2>
                    <p className="mt-1 text-sm text-second">{section.description}</p>
                    <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {section.cards.map((category) => (
                            <li key={category.name}>
                                <Link
                                    href={category.href}
                                    className="group flex h-full flex-col rounded-2xl border border-secondaryLine bg-bg px-5 py-4 transition-colors hover:border-fireflyBrand"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="font-medium text-main group-hover:text-fireflyBrand">
                                            {category.name}
                                        </p>
                                        {category.count !== null ? (
                                            <span className="shrink-0 rounded-full bg-thirdMain px-2 py-0.5 text-xs font-semibold text-third">
                                                {category.count}
                                            </span>
                                        ) : null}
                                    </div>
                                    <p className="mt-1 text-sm text-second">{category.description}</p>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </main>
    );
}
