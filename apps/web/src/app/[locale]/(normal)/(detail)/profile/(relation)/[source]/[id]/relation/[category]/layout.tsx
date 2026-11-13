import { isFollowCategory, REQUIRE_LOGIN_FOLLOWING_CATEGORY } from '@dimensiondev/constants/computed';
import type { FollowCategory, SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { Trans } from '@lingui/react/macro';
import type { Metadata } from 'next';
import { cacheLife } from 'next/cache.js';
import { notFound } from 'next/navigation.js';
import { type PropsWithChildren, Suspense } from 'react';

import { FollowPageLayout } from '#/app/[locale]/(normal)/(detail)/profile/pages/FollowPageLayout.js';
import { ProfileRelationContextProvider } from '#/app/[locale]/(normal)/(detail)/profile/pages/ProfileRelationContextProvider.js';
import { RelationLoadingFallback } from '#/app/[locale]/(normal)/(detail)/profile/pages/RelationLoadingFallback.js';
import { DetailHeader } from '#/components/DetailHeader.js';
import { LoginRequiredGuard } from '#/components/LoginRequiredGuard.js';
import { NoSSR } from '#/components/NoSSR.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { resolveProfilePagePathname } from '#/helpers/resolveProfilePagePathname.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';
import { setupLocaleFromParams } from '#/i18n/static.js';
import { getProfilePageMetadata } from '#/providers/firefly/metadata/getProfilePageMetadata.js';

interface Props extends LayoutProps<{ id: string; category: string; source: string; locale: string }> {}

export async function generateMetadata(props: Props): Promise<Metadata> {
    const { source, id } = await props.params;
    // Public URL stays /followers|/following|/mutuals (proxy rewrite). Point Google
    // at the bare profile and keep the list page out of the index.
    const pathname = resolveProfilePagePathname(source, id);
    const metadata = await getProfilePageMetadata(source, id, pathname);
    return {
        ...metadata,
        robots: { index: false, follow: true },
    };
}

export default async function Layout(props: Props) {
    const params = await props.params;
    setupLocaleFromParams(params.locale);
    if (!isFollowCategory(params.category)) notFound();
    const category = params.category as FollowCategory;

    const source = resolveSourceFromUrlNoFallback(params.source);
    if (!source || !isSocialSource(source) || source === Source.Twitter) notFound();

    // Stream a fallback while the profile loads instead of blocking this segment's render.
    return (
        <Suspense fallback={<RelationLoadingFallback />}>
            <RelationLayoutChrome id={params.id} source={source} category={category}>
                {props.children}
            </RelationLayoutChrome>
        </Suspense>
    );
}

async function RelationLayoutChrome({
    id,
    source,
    category,
    children,
}: PropsWithChildren<{ id: string; source: SocialSource; category: FollowCategory }>) {
    'use cache';
    cacheLife({ revalidate: 300 });
    const profile = await resolveSocialMediaProvider(source)
        .getProfileByHandle(id)
        .catch(() => null);
    if (!profile) notFound();

    const displayName = profile.displayName ? (
        profile.displayName
    ) : profile.handle ? (
        `@${profile.handle}`
    ) : (
        <Trans>Unknown</Trans>
    );

    return (
        <>
            <DetailHeader title={displayName} />
            <FollowPageLayout profile={profile} category={category}>
                <LoginRequiredGuard
                    source={profile.source}
                    required={REQUIRE_LOGIN_FOLLOWING_CATEGORY.includes(category)}
                >
                    <NoSSR mode="mounted">
                        <ProfileRelationContextProvider profile={profile}>{children}</ProfileRelationContextProvider>
                    </NoSSR>
                </LoginRequiredGuard>
            </FollowPageLayout>
        </>
    );
}
