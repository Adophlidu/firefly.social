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
    const [lastPathname, setLastPathname] = useState(
        !isRoutePathname(pathname, '/post/:source/:id/photos/:index', true) ? pathname : '',
    );

    useUpdateEffect(() => {
        if (isRoutePathname(pathname, '/post/:source/:id/photos/:index', true)) return;

        setLastPathname(pathname);
    }, [pathname]);

    if (
        isOneOf?.some((includedPath) =>
            typeof includedPath === 'string'
                ? isRoutePathname(lastPathname, includedPath, exact)
                : new RegExp(includedPath.r, includedPath.flags).test(lastPathname),
        )
    ) {
        return <>{children}</>;
    }

    if (
        isNotOneOf &&
        !isNotOneOf.some((excludedPath) =>
            typeof excludedPath === 'string'
                ? isRoutePathname(lastPathname, excludedPath, exact)
                : new RegExp(excludedPath.r, excludedPath.flags).test(lastPathname),
        )
    ) {
        return <>{children}</>;
    }

    return otherwise;
});
