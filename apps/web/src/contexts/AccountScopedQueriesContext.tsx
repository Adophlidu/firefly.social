'use client';

import type { SocialSource } from '@dimensiondev/enums';
import type { FireflyProfile } from '@dimensiondev/types/firefly';
import { createContext } from 'react';

import type { PostByAnonymousRateLimitsResponse } from '#/providers/types/Firefly.js';

export interface AnonymousPostAvailability {
    data: PostByAnonymousRateLimitsResponse['data'];
    loading: boolean;
    canPost: boolean;
    sources: SocialSource[];
}

export const DISABLED_ANONYMOUS_POST_AVAILABILITY: AnonymousPostAvailability = {
    data: undefined,
    loading: false,
    canPost: false,
    sources: [],
};

/**
 * Account-level query results that every feed row reads. AccountScopedQueriesProvider
 * subscribes once at the root, so rows don't each mount their own QueryObserver.
 */
export const AnonymousPostAvailabilityContext = createContext<AnonymousPostAvailability>(
    DISABLED_ANONYMOUS_POST_AVAILABILITY,
);

export const CurrentFireflyProfilesContext = createContext<FireflyProfile[]>([]);
