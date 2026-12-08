'use client';

import type { ProfileCategory, ProfilePageSourceInURL } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { FeedSkeleton } from '@dimensiondev/ui/FeedSkeleton';
import { Loading } from '@dimensiondev/ui/Loading';
import { notFound, useSearchParams } from 'next/navigation.js';
import { Suspense, useContext, useMemo } from 'react';

import { ProfilePageTimeline } from '#/components/Profile/ProfilePageTimeline.js';
import { ProfileContext, ProfileFeedInitialDataProvider } from '#/contexts/ProfileContext.js';
import { isProfilePageSource } from '#/helpers/isSource.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';
import { resolveSpecialProfileIdentity } from '#/helpers/resolveSpecialProfileIdentity.js';
import type { ProfileFeedInitialData } from '#/providers/firefly/metadata/getProfilePageData.js';

// Not `memo()`: a server component renders this, and a memo client component there is remounted
// with every RSC payload, which drops the state Next kept in the hidden page (#12805).
export function ProfileCategoryPage({
    initialFeedPage,
    params,
}: {
    initialFeedPage?: ProfileFeedInitialData;
    params: { id: string; category: ProfileCategory; source: ProfilePageSourceInURL };
}) {
    const { identity: cachedIdentity, refreshedSocialProfile } = useContext(ProfileContext);
    const searchParams = useSearchParams();
    const source = resolveSourceFromUrlNoFallback(params.source);
    if (!source || !isProfilePageSource(source)) notFound();

    const farcasterId = source === Source.Farcaster ? searchParams.get('fid') : null;
    const profileId = refreshedSocialProfile?.profileId || cachedIdentity?.id || farcasterId || params.id;
    const identity = useMemo(() => resolveSpecialProfileIdentity({ id: profileId, source }), [profileId, source]);
    const isWalletSource = source === Source.Wallet || source === Source.WalletMix;

    return (
        <ProfileFeedInitialDataProvider initialFeedPage={initialFeedPage}>
            <Suspense fallback={isWalletSource ? <FeedSkeleton /> : <Loading />}>
                <ProfilePageTimeline category={params.category} identity={identity} />
            </Suspense>
        </ProfileFeedInitialDataProvider>
    );
}
