import type { LayoutProps } from '@dimensiondev/types';
import { notFound } from 'next/navigation.js';

import { EngagementLayout } from '#/app/[locale]/(normal)/(detail)/post/[source]/[id]/pages/EngagementLayout.js';
import { SignedOutGetAppCard } from '#/components/DownloadApp/SignedOutGetAppCard.js';
import { LoginRequiredGuard } from '#/components/LoginRequiredGuard.js';
import { isRequestedLoginSource } from '#/helpers/isRequestedLoginSource.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { isEngagementType } from '#/helpers/parseEngagementUrl.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';

interface Props extends LayoutProps<{ source: string; id: string; type: string }> {}

export default async function Layout(props: Props) {
    const params = await props.params;

    const source = resolveSourceFromUrlNoFallback(params.source);
    if (!source || !isSocialSource(source)) notFound();

    if (!isEngagementType(params.type)) notFound();

    // Engagement lists on requested-login sources (X) need a client session;
    // keep them gated now that the blanket post/layout.tsx guard is gone.
    return (
        <>
            <EngagementLayout source={source} id={params.id} type={params.type}>
                <LoginRequiredGuard source={source} required={isRequestedLoginSource(source)}>
                    {props.children}
                </LoginRequiredGuard>
            </EngagementLayout>
            <SignedOutGetAppCard />
        </>
    );
}
