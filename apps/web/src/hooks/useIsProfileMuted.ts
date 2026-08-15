'use client';

import { Source } from '@dimensiondev/enums';
import { useQuery } from '@tanstack/react-query';

import { queryMutedProfile } from '#/batches/queryMutedProfiles.js';
import { queryClient } from '#/configs/queryClient.js';
import { createProfileMutedQueryKey, resolveProfileMutedViewerSource } from '#/helpers/createProfileMutedQueryKey.js';
import { getCurrentProfileFromStorage } from '#/helpers/getCurrentProfileFromStorage.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { useFireflyAccountId } from '#/hooks/useFireflyAccountId.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export function useIsProfileMuted(source: Source, profileId: string, blocking?: boolean, enabled = true) {
    const isLogin = useIsLoginFirefly();
    const isLoginBsky = useIsLogin(Source.Bsky);
    const currentProfiles = useCurrentProfilesAll();
    const fireflyAccountId = useFireflyAccountId();
    const socialViewerId = isSocialSource(source) ? currentProfiles[source]?.profileId : undefined;
    const viewerProfileId = source === Source.Bsky || source === Source.Twitter ? socialViewerId : fireflyAccountId;

    const validParameters = !!source && !!profileId && enabled;
    const canQuery = validParameters && ((source === Source.Bsky && isLoginBsky) || isLogin);

    const { data } = useQuery({
        enabled: canQuery,
        queryKey: createProfileMutedQueryKey(source, profileId, viewerProfileId),
        staleTime: 600_000,
        queryFn: () => queryMutedProfile(source, profileId, viewerProfileId),
    });

    return data ?? blocking ?? false;
}

export function isProfileMuted(profile: Profile) {
    const viewerProfile = getCurrentProfileFromStorage(resolveProfileMutedViewerSource(profile.source));
    const blocked = queryClient.getQueryData<boolean>(
        createProfileMutedQueryKey(profile.source, profile.profileId, viewerProfile?.profileId),
    );
    return blocked ?? profile.viewerContext?.blocking;
}
