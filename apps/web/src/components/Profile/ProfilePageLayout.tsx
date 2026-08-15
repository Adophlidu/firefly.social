'use client';

import type { LoginFallbackSource, ProfilePageSource, RequestedLoginSource } from '@dimensiondev/enums';
import { useQuery } from '@tanstack/react-query';
import { memo, type ReactNode } from 'react';

import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { FireflyAccountInfo } from '#/components/Profile/FireflyAccountInfo.js';
import { ProfileContextProvider } from '#/components/Profile/ProfileContext.js';
import { ProfileInfoCard } from '#/components/Profile/ProfileInfoCard.js';
import { ProfileBodySkeleton } from '#/components/Profile/ProfilePageSkeleton.js';
import { ProfileSourceTabs } from '#/components/Profile/ProfileSourceTabs/index.js';
import { SuspendedAccountFallback } from '#/components/SuspendedAccountFallback.js';
import { STALE_TIMES } from '#/constants/query.js';
import { notFound } from '#/esm/navigation.js';
import { classifyProfileAccessError } from '#/helpers/classifyProfileAccessError.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useAsyncStatus } from '#/hooks/useAsyncStatus.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import type { ProfilePageData } from '#/providers/firefly/metadata/getProfilePageData.js';
import type { FireflyIdentity, WalletProfile, WalletProfiles } from '#/providers/types/Firefly.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { ProfileStatus } from '#/providers/types/SocialMedia.js';

interface ProfileHeaderProps {
    identity: FireflyIdentity;
    identityFromUrl: FireflyIdentity;
    relatedProfile: WalletProfiles;
    walletProfile?: WalletProfile | null;
}

const ProfileHeader = memo(function ProfileHeader({
    identity,
    identityFromUrl,
    relatedProfile,
    walletProfile,
}: ProfileHeaderProps) {
    return (
        <>
            <FireflyAccountInfo relatedProfile={relatedProfile} identity={identity} walletProfile={walletProfile} />
            <ProfileSourceTabs identity={identity} identityFromUrl={identityFromUrl} />
        </>
    );
});

type ContentState = 'active' | 'auth-required' | 'loading' | 'suspended';

const ProfileScaffold = memo(function ProfileScaffold({
    children,
    pageData,
    socialProfile,
    source,
    state,
    enableProfileRefresh = true,
}: {
    children?: ReactNode;
    pageData: ProfilePageData;
    socialProfile: Profile | null;
    source: ProfilePageSource;
    state: ContentState;
    enableProfileRefresh?: boolean;
}) {
    const unavailable =
        state === 'suspended' ||
        socialProfile?.status === ProfileStatus.Inactive ||
        (state === 'active' && !socialProfile && !pageData.walletProfile);
    const contextProfile = unavailable ? null : socialProfile;

    return (
        <ProfileContextProvider
            profiles={pageData.profiles}
            identity={pageData.identity}
            socialProfile={contextProfile}
            enableProfileRefresh={enableProfileRefresh}
        >
            <ProfileHeader
                identity={pageData.identity}
                identityFromUrl={pageData.identityFromUrl}
                relatedProfile={pageData.relatedProfile}
                walletProfile={pageData.walletProfile}
            />
            {state === 'loading' ? (
                <ProfileBodySkeleton />
            ) : state === 'auth-required' ? (
                <NotLoginFallback source={source as LoginFallbackSource} className="md:!pt-0" />
            ) : unavailable ? (
                <SuspendedAccountFallback />
            ) : (
                <>
                    <ProfileInfoCard
                        source={source}
                        walletProfile={pageData.walletProfile}
                        hasFireflyAccount={!!pageData.relatedProfile.account}
                    />
                    {children}
                </>
            )}
        </ProfileContextProvider>
    );
});

const RequestedLoginProfileLayout = memo(function RequestedLoginProfileLayout({
    children,
    pageData,
    source,
    urlId,
}: {
    children: ReactNode;
    pageData: ProfilePageData;
    source: RequestedLoginSource;
    urlId: string;
}) {
    const isSyncing = useAsyncStatus(source);
    const currentProfile = useCurrentProfile(source);
    const isAuthenticated = !!currentProfile?.profileId;
    const enabled = !isSyncing && isAuthenticated;
    const {
        data: socialProfile,
        error,
        isLoading,
    } = useQuery({
        enabled,
        queryKey: ['profile', source, urlId, currentProfile?.profileId, 'profile-route'],
        queryFn: () => resolveSocialMediaProvider(source).getProfileByHandle(urlId, true),
        refetchOnWindowFocus: false,
        staleTime: STALE_TIMES.MINUTE_1,
        retry: (failureCount, queryError) => classifyProfileAccessError(queryError) === 'unknown' && failureCount < 2,
    });
    const errorKind = classifyProfileAccessError(error);

    if (isSyncing) {
        return (
            <ProfileScaffold
                pageData={pageData}
                socialProfile={null}
                source={source}
                state="loading"
                enableProfileRefresh={false}
            />
        );
    }
    if (!isAuthenticated || errorKind === 'auth-required') {
        return (
            <ProfileScaffold pageData={pageData} socialProfile={null} source={source} state="auth-required">
                {children}
            </ProfileScaffold>
        );
    }
    if (errorKind === 'not-found') notFound();
    if (errorKind === 'suspended') {
        return (
            <ProfileScaffold pageData={pageData} socialProfile={null} source={source} state="suspended">
                {children}
            </ProfileScaffold>
        );
    }
    if (error) throw error;
    if (isLoading || !socialProfile) {
        return (
            <ProfileScaffold
                pageData={pageData}
                socialProfile={null}
                source={source}
                state="loading"
                enableProfileRefresh={false}
            />
        );
    }

    return (
        <ProfileScaffold
            pageData={pageData}
            socialProfile={socialProfile}
            source={source}
            state="active"
            enableProfileRefresh={false}
        >
            {children}
        </ProfileScaffold>
    );
});

export const ProfilePageLayout = memo(function ProfilePageLayout({
    children,
    pageData,
    requestedLoginSource,
    source,
    urlId,
}: {
    children: ReactNode;
    pageData: ProfilePageData;
    requestedLoginSource?: RequestedLoginSource;
    source: ProfilePageSource;
    urlId: string;
}) {
    if (requestedLoginSource) {
        return (
            <RequestedLoginProfileLayout source={requestedLoginSource} urlId={urlId} pageData={pageData}>
                {children}
            </RequestedLoginProfileLayout>
        );
    }

    return (
        <ProfileScaffold
            pageData={pageData}
            socialProfile={pageData.socialProfile}
            source={source}
            state={pageData.accountSuspended ? 'suspended' : 'active'}
        >
            {children}
        </ProfileScaffold>
    );
});
