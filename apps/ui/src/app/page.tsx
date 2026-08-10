import { CATALOG, getFirstEntrySlug } from '#/catalog/registry.js';
import { Link } from '#/esm/Link.js';

const CATEGORIES = [
    { name: 'Colors', href: '/colors', description: 'Theme tokens used across the Firefly product.' },
    ...CATALOG.map((category) => ({
        name: category.label,
        href: `/${category.slug}/${getFirstEntrySlug(category.slug)}`,
        description: category.description,
    })),
];

export default function HomePage() {
    return (
        <main className="mx-auto max-w-3xl px-6 py-16">
            <h1 className="text-3xl font-bold">Component catalog</h1>
            <p className="mt-2 text-second">Reusable, presentational primitives from the Firefly design system.</p>

            <ul className="mt-10 grid gap-3 sm:grid-cols-2">
                {CATEGORIES.map((category) => (
                    <li key={category.name}>
                        <Link
                            href={category.href}
                            className="block rounded-2xl border border-line bg-bg px-5 py-4 transition-colors hover:border-fireflyBrand"
                        >
                            <p className="font-medium">{category.name}</p>
                            <p className="mt-1 text-sm text-second">{category.description}</p>
                        </Link>
                    </li>
                ))}
            </ul>
        </main>
    );
}
