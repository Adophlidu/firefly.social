'use client';

import type { PageRoute } from '@dimensiondev/enums';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { memo, type ReactNode } from 'react';

import { usePhotoPreviewAwarePathname } from '#/hooks/usePhotoPreviewAwareLocation.js';

interface RE {
    r: string;
    flags?: string;
}

interface IfPathname {
    exact?: boolean;
    isOneOf?: Array<PageRoute | `/${string}` | RE>;
    isNotOneOf?: Array<PageRoute | `/${string}` | RE>;
    children: ReactNode;
    otherwise?: ReactNode;
}

export const IfPathname = memo(function IfPathname({
    exact = false,
    isOneOf,
    isNotOneOf,
    children,
    otherwise = null,
}: IfPathname) {
    // While the photo preview modal is open this is the page underneath it, so opening the
    // modal does not switch the underlying tabs. Other navigations match in the same render.
    // Normalize away the locale prefix so /en/signup matches the same routes as /signup.
    const pathnameToMatch = stripLocalePathname(usePhotoPreviewAwarePathname());

    if (
        isOneOf?.some((includedPath) =>
            typeof includedPath === 'string'
                ? isRoutePathname(pathnameToMatch, includedPath, exact)
                : new RegExp(includedPath.r, includedPath.flags).test(pathnameToMatch),
        )
    ) {
        return <>{children}</>;
    }

    if (
        isNotOneOf &&
        !isNotOneOf.some((excludedPath) =>
            typeof excludedPath === 'string'
                ? isRoutePathname(pathnameToMatch, excludedPath, exact)
                : new RegExp(excludedPath.r, excludedPath.flags).test(pathnameToMatch),
        )
    ) {
        return <>{children}</>;
    }

    return otherwise;
});
