import { getCategory } from '#/catalog/registry.js';
import { Link } from '#/esm/Link.js';

interface BreadcrumbProps {
    categoryLabel: string;
    categorySlug: string;
    title: string;
}

export function Breadcrumb({ categoryLabel, categorySlug, title }: BreadcrumbProps) {
    const firstEntrySlug = getCategory(categorySlug)?.entries[0]?.slug;
    const categoryHref = firstEntrySlug ? `/${categorySlug}/${firstEntrySlug}` : `/${categorySlug}`;

    return (
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-second">
            <Link href="/" className="hover:text-fireflyBrand hover:underline">
                All categories
            </Link>
            <span aria-hidden>/</span>
            <Link href={categoryHref} className="hover:text-fireflyBrand hover:underline">
                {categoryLabel}
            </Link>
            <span aria-hidden>/</span>
            <span className="text-main">{title}</span>
        </nav>
    );
}
