import { CATALOG, countCategoryEntries } from '#/catalog/registry.js';
import { Link } from '#/esm/Link.js';

const totalEntries = CATALOG.reduce((sum, category) => sum + countCategoryEntries(category), 0);

const CATEGORIES = [
    { name: 'Colors', href: '/colors', description: 'Theme tokens used across the Firefly product.', count: null },
    ...CATALOG.map((category) => ({
        name: category.label,
        href: `/${category.slug}/${category.entries[0].slug}`,
        description: category.description,
        count: countCategoryEntries(category),
    })),
];

export default function HomePage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <h1 className="text-3xl font-bold">Firefly UI</h1>
            <p className="mt-2 max-w-2xl text-second">
                Live documentation for {totalEntries} reusable, presentational components from{' '}
                <span className="text-main">@dimensiondev/ui</span>, the shared component package behind the Firefly
                product.
            </p>

            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {CATEGORIES.map((category) => (
                    <li key={category.name}>
                        <Link
                            href={category.href}
                            className="group flex h-full flex-col rounded-2xl border border-line bg-bg px-5 py-4 transition-colors hover:border-fireflyBrand"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <p className="font-medium text-main group-hover:text-fireflyBrand">{category.name}</p>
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
        </main>
    );
}
