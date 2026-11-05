import type { LayoutProps } from '@dimensiondev/types';
import { Loading } from '@dimensiondev/ui/Loading';
import { notFound } from 'next/navigation.js';
import { Suspense } from 'react';

import { SignedOutGetAppCard } from '#/components/DownloadApp/SignedOutGetAppCard.js';
import { ProfilePageLayout } from '#/components/Profile/ProfilePageLayout.js';
import { createProfileJsonLd, serializeJsonLd } from '#/helpers/createProfileJsonLd.js';
import { hasNotFoundError } from '#/helpers/hasNotFoundError.js';
import { isRequestedLoginSource } from '#/helpers/isRequestedLoginSource.js';
import { isProfilePageSource } from '#/helpers/isSource.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';
import { getProfilePageData } from '#/providers/firefly/metadata/getProfilePageData.js';

interface Props extends LayoutProps<{ id: string; source: string }> {}

export default function Layout(props: Props) {
    return (
        <>
            <Suspense fallback={<Loading />}>
                <ProfileLayoutContent {...props} />
            </Suspense>
            <SignedOutGetAppCard />
        </>
    );
}

async function ProfileLayoutContent(props: Props) {
    const params = await props.params;
    const source = resolveSourceFromUrlNoFallback(params.source);
    if (!source || !isProfilePageSource(source)) notFound();

    const requestedLoginSource = isRequestedLoginSource(source) ? source : undefined;
    let pageData: Awaited<ReturnType<typeof getProfilePageData>>;
    try {
        pageData = await getProfilePageData(source, params.id, !requestedLoginSource);
    } catch (error) {
        // X wraps a missing handle in an AggregateError (nitter + official API attempts).
        if (hasNotFoundError(error)) notFound();
        throw error;
    }
    if (pageData.accountNotFound) notFound();

    const jsonLd = pageData.socialProfile ? (
        <script
            type="application/ld+json"
            // eslint-disable-next-line react/no-danger -- JSON-LD is serialized with `<` escaped
            dangerouslySetInnerHTML={{ __html: serializeJsonLd(createProfileJsonLd(pageData.socialProfile)) }}
        />
    ) : null;

    return (
        <>
            {jsonLd}
            <ProfilePageLayout
                pageData={pageData}
                requestedLoginSource={requestedLoginSource}
                source={source}
                urlId={params.id}
            >
                {props.children}
            </ProfilePageLayout>
        </>
    );
}
