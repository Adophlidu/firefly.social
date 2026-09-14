'use client';

import { Source } from '@dimensiondev/enums';
import { skipToken, useQuery } from '@tanstack/react-query';
import { createContext, memo, type PropsWithChildren, useContext, useMemo } from 'react';

import { STALE_TIMES } from '#/constants/query.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useAsyncStatus } from '#/hooks/useAsyncStatus.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import type { ProfileFeedInitialData } from '#/providers/firefly/metadata/getProfilePageData.js';
import type { FireflyIdentity, FireflyProfile } from '#/providers/types/Firefly.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface ProfileContextProviderProps {
    profiles: FireflyProfile[];
    identity?: FireflyIdentity;
    socialProfile: Profile | null;
    initialFeedPage?: ProfileFeedInitialData;
    enableProfileRefresh?: boolean;
}

export const ProfileContext = createContext<
    Omit<ProfileContextProviderProps, 'enableProfileRefresh' | 'socialProfile'> & {
        refreshedSocialProfile: Profile | null;
        isRefreshing: boolean;
    }
>({
    profiles: [],
    isRefreshing: false,
    refreshedSocialProfile: null,
});

export const ProfileContextProvider = memo(function ProfileContextProvider({
    children,
    identity,
    profiles,
    socialProfile,
    initialFeedPage,
    enableProfileRefresh = true,
}: PropsWithChildren<ProfileContextProviderProps>) {
    const source = socialProfile?.source || Source.Farcaster;
    const isSyncing = useAsyncStatus(source);
    const currentProfile = useCurrentProfile(source);

    const enabled = enableProfileRefresh && !!socialProfile && !isSyncing;
    const { data: refreshedProfile, isLoading } = useQuery({
        enabled,
        staleTime: STALE_TIMES.MINUTE_1,

        refetchOnWindowFocus: false,
        refetchOnReconnect: 'always',
        queryKey: ['profile', socialProfile?.source, socialProfile?.profileId, currentProfile?.profileId, 'refreshed'],
        queryFn: !enabled
            ? skipToken
            : () => resolveSocialMediaProvider(socialProfile.source).getProfileById(socialProfile.profileId, true),
    });

    const cachedValue = useMemo(
        () => ({
            identity,
            profiles,
            initialFeedPage,
            isRefreshing: (enableProfileRefresh && isLoading) || isSyncing,
            refreshedSocialProfile: refreshedProfile || socialProfile,
        }),
        [
            identity,
            profiles,
            initialFeedPage,
            enableProfileRefresh,
            isLoading,
            isSyncing,
            refreshedProfile,
            socialProfile,
        ],
    );

    return <ProfileContext.Provider value={cachedValue}>{children}</ProfileContext.Provider>;
});

export const ProfileFeedInitialDataProvider = memo(function ProfileFeedInitialDataProvider({
    children,
    initialFeedPage,
}: PropsWithChildren<{ initialFeedPage?: ProfileFeedInitialData }>) {
    const parentValue = useContext(ProfileContext);
    const value = useMemo(() => ({ ...parentValue, initialFeedPage }), [parentValue, initialFeedPage]);
    return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
});
