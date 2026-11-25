'use client';

import type { ReactNode } from 'react';

import {
    AnonymousPostAvailabilityContext,
    CurrentFireflyProfilesContext,
} from '#/contexts/AccountScopedQueriesContext.js';
import { useAnonymousPostAvailabilityQuery } from '#/hooks/useAnonymousPostAvailability.js';
import { useCurrentFireflyProfilesAllQuery } from '#/hooks/useCurrentFireflyProfiles.js';

/** Subscribes once to account-level queries that every feed row would otherwise observe. */
export function AccountScopedQueriesProvider({ children }: { children: ReactNode }) {
    const anonymousPostAvailability = useAnonymousPostAvailabilityQuery();
    const currentFireflyProfiles = useCurrentFireflyProfilesAllQuery();

    return (
        <AnonymousPostAvailabilityContext.Provider value={anonymousPostAvailability}>
            <CurrentFireflyProfilesContext.Provider value={currentFireflyProfiles}>
                {children}
            </CurrentFireflyProfilesContext.Provider>
        </AnonymousPostAvailabilityContext.Provider>
    );
}
