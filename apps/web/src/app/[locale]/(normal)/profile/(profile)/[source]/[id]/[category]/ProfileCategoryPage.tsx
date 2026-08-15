'use client';

import type { ProfileCategory, ProfilePageSourceInURL } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { memo, Suspense, useContext, useMemo } from 'react';

import { ProfileContext, ProfileFeedInitialDataProvider } from '#/components/Profile/ProfileContext.js';
import { ProfileFeedSkeleton } from '#/components/Profile/ProfilePageSkeleton.js';
import { ProfilePageTimeline } from '#/components/Profile/ProfilePageTimeline.js';
import { notFound, useSearchParams } from '#/esm/navigation.js';
import { isProfilePageSource } from '#/helpers/isSource.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';
import { resolveSpecialProfileIdentity } from '#/helpers/resolveSpecialProfileIdentity.js';
import type { ProfileFeedInitialData } from '#/providers/firefly/metadata/getProfilePageData.js';

export const ProfileCategoryPage = memo(function ProfileCategoryPage({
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

    return (
        <ProfileFeedInitialDataProvider initialFeedPage={initialFeedPage}>
            <Suspense fallback={<ProfileFeedSkeleton />}>
                <ProfilePageTimeline category={params.category} identity={identity} />
            </Suspense>
        </ProfileFeedInitialDataProvider>
    );
});
