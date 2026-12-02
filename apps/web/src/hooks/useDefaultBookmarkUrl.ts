'use client';

import { BOOKMARK_SOURCES, DEFAULT_BOOKMARK_SOURCE } from '@dimensiondev/constants/computed';
import { Source } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { useMemo } from 'react';

import { resolveBookmarkUrl } from '#/helpers/resolveBookmarkUrl.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';

/** The first bookmark tab that has content for the signed-in accounts. */
export function useDefaultBookmarkUrl() {
    const allProfiles = useCurrentProfilesAll();

    return useMemo(() => {
        const expectedSource = BOOKMARK_SOURCES.find((source) => {
            switch (source) {
                case Source.Farcaster:
                case Source.Bsky:
                case Source.Lens:
                    return !!allProfiles[source]?.profileId;
                case Source.Article:
                case Source.Tokens:
                case Source.Prediction:
                case Source.DAOs:
                    return true;
                default:
                    safeUnreachable(source);
                    return false;
            }
        });

        return resolveBookmarkUrl(expectedSource || DEFAULT_BOOKMARK_SOURCE);
    }, [allProfiles]);
}
