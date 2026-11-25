import { EMPTY_LIST } from '@dimensiondev/constants';
import { SORTED_SOCIAL_SOURCES } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import type { FireflyProfile } from '@dimensiondev/types/firefly';
import { compact, first, uniqBy } from 'lodash-es';
import { useContext, useMemo } from 'react';

import { CurrentFireflyProfilesContext } from '#/contexts/AccountScopedQueriesContext.js';
import { toFireflyIdentityId } from '#/helpers/isSameProfile.js';
import { resolveFireflyIdentity } from '#/helpers/resolveFireflyProfileId.js';
import { useAllProfiles } from '#/hooks/useAllProfiles.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';

function useCurrentFireflyProfiles() {
    const profilesAll = useCurrentProfilesAll();

    // convert currentProfileAll to currentFireflyProfiles
    return useMemo<FireflyProfile[]>(() => {
        const currentFarcasterProfile = profilesAll[Source.Farcaster];
        const currentLensProfile = profilesAll[Source.Lens];
        const currentTwitterProfile = profilesAll[Source.Twitter];
        const currentBskyProfile = profilesAll[Source.Bsky];

        return compact([
            currentFarcasterProfile
                ? {
                      identity: {
                          id: currentFarcasterProfile.profileId,
                          source: Source.Farcaster,
                      },
                      handle: currentFarcasterProfile.handle,
                      displayName: currentFarcasterProfile.handle,
                      __origin__: null,
                  }
                : undefined,
            currentLensProfile
                ? {
                      identity: {
                          id: currentLensProfile.handle,
                          source: Source.Lens,
                      },
                      handle: currentLensProfile.handle,
                      displayName: currentLensProfile.handle,
                      __origin__: null,
                  }
                : undefined,
            currentTwitterProfile
                ? {
                      identity: {
                          id: currentTwitterProfile.profileId,
                          source: Source.Twitter,
                      },
                      handle: currentTwitterProfile.handle,
                      displayName: currentTwitterProfile.handle,
                      __origin__: null,
                  }
                : undefined,
            currentBskyProfile
                ? {
                      identity: {
                          id: currentBskyProfile.handle,
                          source: Source.Bsky,
                      },
                      handle: currentBskyProfile.handle,
                      displayName: currentBskyProfile.handle,
                      __origin__: null,
                  }
                : undefined,
        ]).sort(
            (a, b) =>
                SORTED_SOCIAL_SOURCES.indexOf(a.identity.source as SocialSource) -
                SORTED_SOCIAL_SOURCES.indexOf(b.identity.source as SocialSource),
        );
    }, [profilesAll]);
}

/** Reads the root subscription; see AccountScopedQueriesProvider. */
export function useCurrentFireflyProfilesAll() {
    return useContext(CurrentFireflyProfilesContext);
}

/** The signed-in social profiles plus their linked profiles. Mounted once, by AccountScopedQueriesProvider. */
export function useCurrentFireflyProfilesAllQuery() {
    const profilesAll = useCurrentProfilesAll();
    const fireflyProfiles = useCurrentFireflyProfiles();

    const twitterIdentity = resolveFireflyIdentity(profilesAll[Source.Twitter]);
    const lensIdentity = resolveFireflyIdentity(profilesAll[Source.Lens]);
    const farcasterIdentity = resolveFireflyIdentity(profilesAll[Source.Farcaster]);
    const bskyIdentity = resolveFireflyIdentity(profilesAll[Source.Bsky]);

    const identity = first(compact([twitterIdentity, lensIdentity, farcasterIdentity, bskyIdentity]));

    const { data: profiles = EMPTY_LIST } = useAllProfiles(identity);

    return useMemo(() => {
        return uniqBy([...fireflyProfiles, ...profiles], (x) => toFireflyIdentityId(x.identity));
    }, [fireflyProfiles, profiles]);
}
