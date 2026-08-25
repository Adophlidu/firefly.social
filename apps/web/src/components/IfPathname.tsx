'use client';

import type { PageRoute } from '@dimensiondev/enums';
import { useUpdateEffect } from '@dimensiondev/hooks/useUpdateEffect';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { memo, type ReactNode, useState } from 'react';

import { usePathname } from '#/esm/navigation.js';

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
    // normalize away the locale prefix so /en/signup matches the same routes as /signup
    const pathname = stripLocalePathname(usePathname());
    const isPhotoPreview = isRoutePathname(pathname, '/post/:source/:id/photos/:index', true);
    const [lastPathname, setLastPathname] = useState(!isPhotoPreview ? pathname : '');

    useUpdateEffect(() => {
        if (isPhotoPreview) return;

        setLastPathname(pathname);
    }, [isPhotoPreview, pathname]);

    // Normal navigations must match the new route in the same render. Delaying them
    // until the effect above can reveal a parallel route outside its transition and
    // make an unresolved slot suspend the whole app shell. Only photo previews retain
    // the previous pathname so opening the modal does not switch the underlying tabs.
    const pathnameToMatch = isPhotoPreview ? lastPathname : pathname;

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
