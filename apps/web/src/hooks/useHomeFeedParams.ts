'use client';

import { useRouter } from '@bprogress/next';
import type { ActivitiesPlatform, SocialDiscoverSource } from '@dimensiondev/enums';
import { HomeTab } from '@dimensiondev/enums';
import { usePathname, useSearchParams } from 'next/navigation.js';
import { useCallback, useEffect, useMemo } from 'react';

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

function useCanonicalSearchParams(isCanonical: boolean, canonicalSearchParams: URLSearchParams) {
    const pathname = usePathname();
    const router = useRouter();
    const canonicalHref = resolveHref(pathname, canonicalSearchParams);

    useEffect(() => {
        if (!isCanonical) router.replace(canonicalHref, { scroll: false });
    }, [canonicalHref, isCanonical, router]);

    return { pathname, router };
}

export function useHomePostSourceParams(tab: HomeTab, availableSources: readonly SocialDiscoverSource[]) {
    const searchParams = useSearchParams();
    const parsed = useMemo(() => {
        if (tab === HomeTab.Discover) {
            return normalizeHomePostSourceSearchParams(new URLSearchParams(searchParams.toString()));
        }
        return normalizeHomeFollowingPostSourceSearchParams(
            new URLSearchParams(searchParams.toString()),
            availableSources,
        );
    }, [availableSources, searchParams, tab]);
    const { pathname, router } = useCanonicalSearchParams(parsed.isCanonical, parsed.searchParams);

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
    const searchParams = useSearchParams();
    const parsed = useMemo(
        () =>
            normalizeHomeActivityPlatformSearchParams(new URLSearchParams(searchParams.toString()), availablePlatforms),
        [availablePlatforms, searchParams],
    );
    const { pathname, router } = useCanonicalSearchParams(parsed.isCanonical, parsed.searchParams);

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
