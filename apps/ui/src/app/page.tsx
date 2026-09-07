import { classNames } from '@dimensiondev/utils/classNames';

import { DESIGN_NAV } from '#/catalog/design-nav.js';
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

function toCard(category: CatalogCategory): CategoryCard {
    return {
        name: category.label,
        href: `/${category.slug}/${category.entries[0].slug}`,
        description: category.description,
        count: countCategoryEntries(category),
    };
}

interface SectionGroup {
    slug: string;
    label: string;
    cards: CategoryCard[];
}

interface HomeSection {
    id: string;
    label: string;
    description: string;
    /** Design section: two-level (sub-category → cards). Others: flat `cards`. */
    groups: SectionGroup[] | null;
    cards: CategoryCard[];
}

const SECTIONS: HomeSection[] = CATALOG_SECTIONS.map((section) => ({
    id: section.id,
    label: section.label,
    description: section.description,
    groups:
        section.id === 'design'
            ? DESIGN_NAV.map((group) => ({
                  slug: group.slug,
                  label: group.label,
                  cards: group.entries.map((entry) => ({
                      name: entry.title,
                      href: entry.href,
                      description: entry.description,
                      count: null,
                  })),
              }))
            : null,
    cards: section.id === 'design' ? [] : getCategoriesBySection(section.id).map(toCard),
}));

function CategoryCardLink({ card }: { card: CategoryCard }) {
    return (
        <Link
            href={card.href}
            className="group flex h-full flex-col rounded-2xl border border-secondaryLine bg-bg px-5 py-4 transition-colors hover:border-fireflyBrand"
        >
            <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-main group-hover:text-fireflyBrand">{card.name}</p>
                {card.count !== null ? (
                    <span className="shrink-0 rounded-full bg-thirdMain px-2 py-0.5 text-xs font-semibold text-third">
                        {card.count}
                    </span>
                ) : null}
            </div>
            <p className="mt-1 text-sm text-second">{card.description}</p>
        </Link>
    );
}

const CARD_GRID = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3';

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
                    {section.groups ? (
                        section.groups.map((group) => (
                            <div key={group.slug} className="mt-6">
                                <h3 className="text-sm font-semibold text-main">{group.label}</h3>
                                <ul className={classNames('mt-3', CARD_GRID)}>
                                    {group.cards.map((card) => (
                                        <li key={card.name}>
                                            <CategoryCardLink card={card} />
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))
                    ) : (
                        <ul className={classNames('mt-4', CARD_GRID)}>
                            {section.cards.map((card) => (
                                <li key={card.name}>
                                    <CategoryCardLink card={card} />
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            ))}
        </main>
    );
}
