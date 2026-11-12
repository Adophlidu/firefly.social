import type { SourceInURL } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation.js';

import { EngagementLayout } from '#/app/[locale]/(normal)/(detail)/post/[source]/[id]/pages/EngagementLayout.js';
import { LoginRequiredGuard } from '#/components/LoginRequiredGuard.js';
import { isRequestedLoginSource } from '#/helpers/isRequestedLoginSource.js';
import { isSocialSource, isSocialSourceInUrl } from '#/helpers/isSource.js';
import { isEngagementType } from '#/helpers/parseEngagementUrl.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';
import { getPostPageMetadata } from '#/providers/firefly/metadata/getPostPageMetadata.js';

interface Props extends LayoutProps<{ source: string; id: string; type: string }> {}

export async function generateMetadata(props: Props): Promise<Metadata> {
    const { source, id, type } = await props.params;
    const pathname = `/post/${source}/${id}`;
    if (!isEngagementType(type) || !isSocialSourceInUrl(source as SourceInURL)) {
        return getPostPageMetadata(source as SourceInURL, id, pathname);
    }

    // Keep /likes|/quotes|/recasts|/mirrors out of the index; canonical is the post.
    const metadata = await getPostPageMetadata(source as SourceInURL, id, pathname);
    return {
        ...metadata,
        robots: { index: false, follow: true },
    };
}

export default async function Layout(props: Props) {
    const params = await props.params;

    const source = resolveSourceFromUrlNoFallback(params.source);
    if (!source || !isSocialSource(source)) notFound();

    if (!isEngagementType(params.type)) notFound();

    // Engagement lists on requested-login sources (X) need a client session;
    // keep them gated now that the blanket post/layout.tsx guard is gone.
    return (
        <EngagementLayout source={source} id={params.id} type={params.type}>
            <LoginRequiredGuard source={source} required={isRequestedLoginSource(source)}>
                {props.children}
            </LoginRequiredGuard>
        </EngagementLayout>
    );
}
