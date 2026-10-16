'use client';

import { useRouter } from '@bprogress/next';
import type { ActivitiesPlatform, SocialDiscoverSource } from '@dimensiondev/enums';
import { HomeTab } from '@dimensiondev/enums';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { usePathname, useSearchParams } from 'next/navigation.js';
import { useCallback, useEffect, useMemo, useState } from 'react';

import {
    normalizeHomeActivityPlatformSearchParams,
    normalizeHomeFollowingPostSourceSearchParams,
    normalizeHomePostSourceSearchParams,
    setHomeActivityPlatforms,
    setHomeFollowingPostSources,
    setHomePostSources,
} from '#/helpers/homeFeedParams.js';

function resolveHref(pathname: string, searchParams: URLSearchParams): string {
    const query = searchParams.toString();
    return query ? `${pathname}?${query}` : pathname;
}

// The photo preview is an intercepted route: the feed stays mounted underneath but
// would read the modal URL, lose its ?source filter and rebuild the list, resetting
// the scroll position. Keep the last feed location while the preview is open.
function useFeedLocation() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const isPhotoPreview = isRoutePathname(stripLocalePathname(pathname), '/post/:source/:id/photos/:index', true);
    const [feedLocation, setFeedLocation] = useState({ pathname, searchParams });

    if (
        !isPhotoPreview &&
        (feedLocation.pathname !== pathname || feedLocation.searchParams.toString() !== searchParams.toString())
    ) {
        setFeedLocation({ pathname, searchParams });
        return { pathname, searchParams, isPhotoPreview };
    }

    return { ...feedLocation, isPhotoPreview };
}

function useCanonicalSearchParams(
    pathname: string,
    isPhotoPreview: boolean,
    isCanonical: boolean,
    canonicalSearchParams: URLSearchParams,
) {
    const router = useRouter();
    const canonicalHref = resolveHref(pathname, canonicalSearchParams);

    useEffect(() => {
        if (!isCanonical && !isPhotoPreview) router.replace(canonicalHref, { scroll: false });
    }, [canonicalHref, isCanonical, isPhotoPreview, router]);

    return { pathname, router };
}

export function useHomePostSourceParams(tab: HomeTab, availableSources: readonly SocialDiscoverSource[]) {
    const { pathname: feedPathname, searchParams, isPhotoPreview } = useFeedLocation();
    const parsed = useMemo(() => {
        if (tab === HomeTab.Discover) {
            return normalizeHomePostSourceSearchParams(new URLSearchParams(searchParams.toString()));
        }
        return normalizeHomeFollowingPostSourceSearchParams(
            new URLSearchParams(searchParams.toString()),
            availableSources,
        );
    }, [availableSources, searchParams, tab]);
    const { pathname, router } = useCanonicalSearchParams(
        feedPathname,
        isPhotoPreview,
        parsed.isCanonical,
        parsed.searchParams,
    );

    const setSelectedSources = useCallback(
        (sources: SocialDiscoverSource[]) => {
            const current = new URLSearchParams(searchParams.toString());
            const next =
                tab === HomeTab.Discover
                    ? setHomePostSources(current, sources)
                    : setHomeFollowingPostSources(current, sources);
            router.push(resolveHref(pathname, next), { scroll: false });
        },
        [pathname, router, searchParams, tab],
    );

    return {
        selectedSources: parsed.selectedValues,
        sources: parsed.selectedValues.length ? parsed.values : [...availableSources],
        setSelectedSources,
    };
}

export function useHomeActivityPlatformParams(availablePlatforms: readonly ActivitiesPlatform[]) {
    const { pathname: feedPathname, searchParams, isPhotoPreview } = useFeedLocation();
    const parsed = useMemo(
        () =>
            normalizeHomeActivityPlatformSearchParams(new URLSearchParams(searchParams.toString()), availablePlatforms),
        [availablePlatforms, searchParams],
    );
    const { pathname, router } = useCanonicalSearchParams(
        feedPathname,
        isPhotoPreview,
        parsed.isCanonical,
        parsed.searchParams,
    );

    const setSelectedPlatforms = useCallback(
        (platforms: ActivitiesPlatform[]) => {
            const next = setHomeActivityPlatforms(
                new URLSearchParams(searchParams.toString()),
                platforms,
                availablePlatforms,
            );
            router.push(resolveHref(pathname, next), { scroll: false });
        },
        [availablePlatforms, pathname, router, searchParams],
    );

    return {
        activePlatforms: parsed.values,
        selectedPlatforms: parsed.selectedValues,
        setSelectedPlatforms,
    };
}
