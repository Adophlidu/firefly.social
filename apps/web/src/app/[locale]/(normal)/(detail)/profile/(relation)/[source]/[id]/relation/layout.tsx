import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { Loading } from '@dimensiondev/ui/Loading';
import { Trans } from '@lingui/react/macro';
import type { Metadata } from 'next';
import { cacheLife } from 'next/cache.js';
import { notFound } from 'next/navigation.js';
import { type PropsWithChildren, Suspense } from 'react';

import { FollowPageLayout } from '#/app/[locale]/(normal)/(detail)/profile/pages/FollowPageLayout.js';
import { ProfileRelationContextProvider } from '#/app/[locale]/(normal)/(detail)/profile/pages/ProfileRelationContextProvider.js';
import { RelationLoadingFallback } from '#/app/[locale]/(normal)/(detail)/profile/pages/RelationLoadingFallback.js';
import { DetailHeader } from '#/components/DetailHeader.js';
import { NoSSR } from '#/components/NoSSR.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { resolveProfilePagePathname } from '#/helpers/resolveProfilePagePathname.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';
import { setupLocaleFromParams } from '#/i18n/static.js';
import { getProfilePageMetadata } from '#/providers/firefly/metadata/getProfilePageMetadata.js';

interface Props extends LayoutProps<{ id: string; source: string; locale: string }> {}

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

// Keep the header, relation tabs, and list Suspense boundary above `[category]` so switching
// between Followers / Following / Mutuals preserves the header, tabs, and current list with
// only the top progress bar instead of flashing loading fallbacks.
export default function Layout(props: Props) {
    return (
        <Suspense fallback={<RelationLoadingFallback />}>
            <RelationLayoutContent params={props.params}>{props.children}</RelationLayoutContent>
        </Suspense>
    );
}

async function RelationLayoutContent({ params, children }: PropsWithChildren<{ params: Props['params'] }>) {
    const resolved = await params;
    setupLocaleFromParams(resolved.locale);

    const source = resolveSourceFromUrlNoFallback(resolved.source);
    if (!source || !isSocialSource(source) || source === Source.Twitter) notFound();

    return (
        <RelationLayoutChrome id={resolved.id} source={source}>
            {children}
        </RelationLayoutChrome>
    );
}

async function RelationLayoutChrome({ id, source, children }: PropsWithChildren<{ id: string; source: SocialSource }>) {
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
            <FollowPageLayout profile={profile}>
                <NoSSR mode="mounted">
                    <ProfileRelationContextProvider profile={profile}>
                        <Suspense fallback={<Loading />}>{children}</Suspense>
                    </ProfileRelationContextProvider>
                </NoSSR>
            </FollowPageLayout>
        </>
    );
}
