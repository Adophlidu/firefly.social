import type { LayoutProps } from '@dimensiondev/types';
import { NotFoundError } from '@dimensiondev/utils/error';
import { Suspense } from 'react';

import { ProfilePageLayout } from '#/components/Profile/ProfilePageLayout.js';
import { ProfileLayoutSkeleton } from '#/components/Profile/ProfilePageSkeleton.js';
import { notFound } from '#/esm/navigation/server.js';
import { createProfileJsonLd, serializeJsonLd } from '#/helpers/createProfileJsonLd.js';
import { isRequestedLoginSource } from '#/helpers/isRequestedLoginSource.js';
import { isProfilePageSource } from '#/helpers/isSource.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';
import { getProfilePageData } from '#/providers/firefly/metadata/getProfilePageData.js';

interface Props extends LayoutProps<{ id: string; source: string }> {}

export default function Layout(props: Props) {
    return (
        <Suspense fallback={<ProfileLayoutSkeleton />}>
            <ProfileLayoutContent {...props} />
        </Suspense>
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
        if (error instanceof NotFoundError || (error instanceof Error && error.name === 'NotFoundError')) notFound();
        throw error;
    }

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
