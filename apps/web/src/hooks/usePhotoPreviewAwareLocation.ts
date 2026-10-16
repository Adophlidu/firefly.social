'use client';

import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { usePathname, useSearchParams } from 'next/navigation.js';
import { useState } from 'react';

const PHOTO_PREVIEW_ROUTE = '/post/:source/:id/photos/:index';

function isPhotoPreviewPathname(pathname: string) {
    return isRoutePathname(stripLocalePathname(pathname), PHOTO_PREVIEW_ROUTE, true);
}

// The photo preview is an intercepted route (`@modal/(.)post/[source]/[id]/photos/[index]`):
// the page underneath stays mounted, but usePathname/useSearchParams report the modal URL.
// While the preview is open this keeps returning the last value seen outside it, so the page
// keeps its tabs and filters; other navigations are reflected in the same render. Mounting
// during a preview, with nothing seen before it, yields the fallback.
function useRetainedOutsidePhotoPreview<T>(pathname: string, value: T, key: string, fallback: T) {
    const isPhotoPreview = isPhotoPreviewPathname(pathname);
    const [retained, setRetained] = useState(() => (isPhotoPreview ? { key: '', value: fallback } : { key, value }));

    if (isPhotoPreview) return { value: retained.value, isPhotoPreview };
    if (retained.key !== key) setRetained({ key, value });
    return { value, isPhotoPreview };
}

/**
 * The pathname of the page under the photo preview modal; an empty string when the
 * preview was opened directly.
 */
export function usePhotoPreviewAwarePathname() {
    const pathname = usePathname();
    return useRetainedOutsidePhotoPreview(pathname, pathname, pathname, '').value;
}

/**
 * Like usePhotoPreviewAwarePathname, plus the search params of that page. Reads
 * useSearchParams, so only use it where the search params are needed.
 */
export function usePhotoPreviewAwareLocation() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { value, isPhotoPreview } = useRetainedOutsidePhotoPreview(
        pathname,
        { pathname, searchParams },
        `${pathname}?${searchParams.toString()}`,
        { pathname: '', searchParams: new URLSearchParams() },
    );
    return { ...value, isPhotoPreview };
}
