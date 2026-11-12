'use client';

import { SORTED_PROFILE_SOURCES } from '@dimensiondev/constants/computed';
import type { ProfilePageSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import type { FireflyIdentity, FireflyProfile } from '@dimensiondev/types/firefly';
import { useQuery } from '@tanstack/react-query';
import { useContext, useMemo } from 'react';

import { useSortFireflyProfiles } from '#/components/Profile/ProfileSourceTabs/useSortFireflyProfiles.js';
import { ProfileContext } from '#/contexts/ProfileContext.js';
import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { useIsMyRelatedProfile } from '#/hooks/useIsMyRelatedProfile.js';
import { getAllRelatedProfilesWithDefault } from '#/services/getAllRelatedProfilesWithDefault.js';

interface ProfileSourceGroup {
    source: ProfilePageSource;
    /** Sorted; the first one is the account the source icon opens. */
    profiles: FireflyProfile[];
}

/** The related accounts of a profile page, grouped by source in display order. */
export function useProfileSourceGroups(identity: FireflyIdentity, identityFromUrl: FireflyIdentity) {
    const { profiles: initialProfiles } = useContext(ProfileContext);
    const isMyProfile = useIsMyRelatedProfile(identity.source, identity.id);
    // Firefly can't look up a Lens custom-namespace route id; the resolved identity is its address.
    const lookupIdentity = identity.source === Source.Lens ? identity : identityFromUrl;
    const { data } = useQuery({
        queryKey: ['logged-in-firefly-profiles', lookupIdentity.source, lookupIdentity.id],
        enabled: isMyProfile,
        queryFn: async () => {
            try {
                const relatedProfiles = await getAllRelatedProfilesWithDefault({
                    source: lookupIdentity.source as ProfilePageSource,
                    id: lookupIdentity.id,
                });
                return formatFireflyProfilesFromWalletProfiles(relatedProfiles) as FireflyProfile[];
            } catch {
                return null;
            }
        },
        initialData: initialProfiles,
    });
    const profiles = data || initialProfiles;
    const sortFireflyProfiles = useSortFireflyProfiles();

    return useMemo<ProfileSourceGroup[]>(
        () =>
            SORTED_PROFILE_SOURCES.map((source) => ({
                source,
                profiles: profiles
                    .filter((profile) => profile.identity.source === source)
                    .sort((a, b) => sortFireflyProfiles(source, identity, a, b)),
            })).filter((group) => group.profiles.length > 0),
        [profiles, identity, sortFireflyProfiles],
    );
}

export function isActiveSourceGroup(source: ProfilePageSource, identity: FireflyIdentity) {
    return identity.source === source || (source === Source.Wallet && identity.source === Source.WalletMix);
}
