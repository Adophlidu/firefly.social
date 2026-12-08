'use client';

import type { LoginFallbackSource, ProfilePageSource, RequestedLoginSource, SocialSource } from '@dimensiondev/enums';
import type { FireflyAccountProfile, FireflyIdentity, WalletProfile } from '@dimensiondev/types/firefly';
import { Loading } from '@dimensiondev/ui/Loading';
import { useQuery } from '@tanstack/react-query';
import { notFound } from 'next/navigation.js';
import { memo, type ReactNode } from 'react';

import { ErrorHandler } from '#/components/ErrorHandler.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { ProfileHero } from '#/components/Profile/ProfileHero.js';
import { ProfileInfoCard } from '#/components/Profile/ProfileInfoCard.js';
import { ProfileAccountSwitcher } from '#/components/Profile/ProfileSourceTabs/ProfileAccountSwitcher.js';
import { useClearProfileSwitch } from '#/components/Profile/ProfileSwitchFallback.js';
import { ProfileTopBar } from '#/components/Profile/ProfileTopBar.js';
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
    source: ProfilePageSource;
    identity: FireflyIdentity;
    identityFromUrl: FireflyIdentity;
    walletProfile?: WalletProfile | null;
    fireflyAccount?: FireflyAccountProfile | null;
}

const ProfileHeader = memo(function ProfileHeader({
    source,
    identity,
    identityFromUrl,
    walletProfile,
    fireflyAccount,
}: ProfileHeaderProps) {
    useClearProfileSwitch();
    return (
        <>
            <ProfileTopBar identity={identity} walletProfile={walletProfile} />
            <ProfileHero
                source={source}
                identity={identity}
                identityFromUrl={identityFromUrl}
                walletProfile={walletProfile}
                fireflyAccount={fireflyAccount}
            />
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
            <ProfileHeader
                source={source}
                identity={pageData.identity}
                identityFromUrl={pageData.identityFromUrl}
                walletProfile={pageData.walletProfile}
                fireflyAccount={pageData.relatedProfile.account?.uid ? pageData.relatedProfile.account : null}
            />
            {state === 'loading' ? (
                <Loading />
            ) : state === 'auth-required' ? (
                <NotLoginFallback source={source as LoginFallbackSource} className="md:!pt-12" />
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
                        accountSwitcher={
                            <ProfileAccountSwitcher
                                identity={pageData.identity}
                                identityFromUrl={pageData.identityFromUrl}
                            />
                        }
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

// Not `memo()`: a server component renders this, and a memo client component there is remounted
// with every RSC payload, which drops the state Next kept in the hidden page (#12805).
export function ProfilePageLayout({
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
}
