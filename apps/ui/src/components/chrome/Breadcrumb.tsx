import { getCategory } from '#/catalog/registry.js';
import { Link } from '#/esm/Link.js';

interface BreadcrumbProps {
    categoryLabel: string;
    categorySlug: string;
    title: string;
    groupLabel?: string;
    groupHref?: string;
}

export function Breadcrumb({ categoryLabel, categorySlug, title, groupLabel, groupHref }: BreadcrumbProps) {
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
            {groupLabel && groupHref ? (
                <>
                    <span aria-hidden>/</span>
                    <Link href={groupHref} className="hover:text-fireflyBrand hover:underline">
                        {groupLabel}
                    </Link>
                </>
            ) : null}
            <span aria-hidden>/</span>
            <span className="text-main">{title}</span>
        </nav>
    );
}
