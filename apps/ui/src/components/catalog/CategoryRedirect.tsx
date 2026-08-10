'use client';

import { memo, useEffect } from 'react';

import { getFirstEntrySlug } from '#/catalog/registry.js';
import { useRouter } from '#/esm/navigation.js';

interface CategoryRedirectProps {
    category: string;
}

/**
 * The old one-page-per-category URLs (`/buttons`, `/overlays`, ...) now live one level
 * deeper at `/[category]/[component]`. Rather than a server redirect() or deleting the
 * route, this swaps the URL to the category's first component client-side (history.replaceState,
 * no round-trip/flash) so old bookmarked/shared links keep landing on real content.
 * See docs/adr/0006-catalog-legacy-category-urls-client-replace.md.
 */
export const CategoryRedirect = memo(function CategoryRedirect({ category }: CategoryRedirectProps) {
    const router = useRouter();

    useEffect(() => {
        const slug = getFirstEntrySlug(category);
        if (slug) router.replace(`/${category}/${slug}`);
    }, [category, router]);

    return null;
});
