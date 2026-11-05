'use client';

import type { LoginFallbackSource, ProfilePageSource, RequestedLoginSource, SocialSource } from '@dimensiondev/enums';
import type { FireflyIdentity, WalletProfile, WalletProfiles } from '@dimensiondev/types/firefly';
import { Loading } from '@dimensiondev/ui/Loading';
import { useQuery } from '@tanstack/react-query';
import { notFound } from 'next/navigation.js';
import { memo, type ReactNode } from 'react';

import { ErrorHandler } from '#/components/ErrorHandler.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { FireflyAccountInfo } from '#/components/Profile/FireflyAccountInfo.js';
import { ProfileInfoCard } from '#/components/Profile/ProfileInfoCard.js';
import { ProfileSourceTabs } from '#/components/Profile/ProfileSourceTabs/index.js';
import { SignedOutProfileBanner } from '#/components/Profile/SignedOutProfileBanner.js';
import { SuspendedAccountFallback } from '#/components/SuspendedAccountFallback.js';
import { STALE_TIMES } from '#/constants/query.js';
import { ProfileContextProvider } from '#/contexts/ProfileContext.js';
import { classifyProfileAccessError } from '#/helpers/classifyProfileAccessError.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useAsyncStatus } from '#/hooks/useAsyncStatus.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import type { ProfilePageData } from '#/providers/firefly/metadata/getProfilePageData.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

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

type ContentState = 'active' | 'auth-required' | 'error' | 'loading' | 'suspended';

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
    const unavailable = state === 'suspended';
    const contextProfile = unavailable ? null : socialProfile;

    return (
        <ProfileContextProvider
            profiles={pageData.profiles}
            identity={pageData.identity}
            socialProfile={contextProfile}
            enableProfileRefresh={enableProfileRefresh}
        >
            {/* Leads the column on purpose: the dock sticks from here to the bottom of the column. */}
            <SignedOutProfileBanner source={source} />
            <ProfileHeader
                identity={pageData.identity}
                identityFromUrl={pageData.identityFromUrl}
                relatedProfile={pageData.relatedProfile}
                walletProfile={pageData.walletProfile}
            />
            {state === 'loading' ? (
                <Loading />
            ) : state === 'auth-required' ? (
                <NotLoginFallback source={source as LoginFallbackSource} className="md:!pt-0" />
            ) : state === 'error' ? (
                children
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

const ClientResolvedProfileLayout = memo(function ClientResolvedProfileLayout({
    children,
    pageData,
    source,
    urlId,
    requireLogin = false,
}: {
    children: ReactNode;
    pageData: ProfilePageData;
    source: SocialSource;
    requireLogin?: boolean;
    urlId: string;
}) {
    const isSyncing = useAsyncStatus(source);
    const currentProfile = useCurrentProfile(source);
    const isAuthenticated = !!currentProfile?.profileId;
    const enabled = !isSyncing && (!requireLogin || isAuthenticated);
    const {
        data: socialProfile,
        error,
        isFetching,
        refetch,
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
    if (requireLogin && (!isAuthenticated || errorKind === 'auth-required')) {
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
    if (error && !isFetching) {
        return (
            <ProfileScaffold pageData={pageData} socialProfile={null} source={source} state="error">
                <ErrorHandler error={error} reset={() => void refetch()} className="h-auto min-h-80" />
            </ProfileScaffold>
        );
    }
    if (!socialProfile) {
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
            <ClientResolvedProfileLayout requireLogin source={requestedLoginSource} urlId={urlId} pageData={pageData}>
                {children}
            </ClientResolvedProfileLayout>
        );
    }

    if (isSocialSource(source) && !pageData.socialProfile && !pageData.accountSuspended) {
        return (
            <ClientResolvedProfileLayout source={source} urlId={pageData.identityFromUrl.id} pageData={pageData}>
                {children}
            </ClientResolvedProfileLayout>
        );
    }
    if (!pageData.socialProfile && !pageData.walletProfile && !pageData.accountSuspended) {
        return (
            <ProfileScaffold pageData={pageData} socialProfile={null} source={source} state="error">
                <ErrorHandler
                    error={new Error('Profile unavailable')}
                    reset={() => window.location.reload()}
                    className="h-auto min-h-80"
                />
            </ProfileScaffold>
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
