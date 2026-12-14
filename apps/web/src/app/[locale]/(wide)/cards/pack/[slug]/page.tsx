import type { LayoutProps } from '@dimensiondev/types';
import { msg } from '@lingui/core/macro';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation.js';
import { Suspense } from 'react';

import LoadingPage from '#/app/[locale]/(wide)/cards/pack/[slug]/loading.js';
import { CardPackDetailPage } from '#/components/Cards/Pack/CardPackDetailPage.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

// The (wide) shell reads the pathname in client components (the sidebar), which cannot be
// prerendered for a dynamic segment; block like the perps market page instead of suspending
// the whole application.
export const instant = false;

type Props = LayoutProps<{ slug: string; locale: string }>;

export async function generateMetadata(props: Props): Promise<Metadata> {
    const { slug } = await props.params;
    return createSiteMetadata(`/cards/pack/${encodeURIComponent(slug)}`, {
        title: await createPageTitleSSR(msg`Cards`),
    });
}

async function CardPackContent(props: Props) {
    const { slug } = await props.params;
    if (!slug) notFound();

    return <CardPackDetailPage slug={slug} />;
}

export default function Page(props: Props) {
    if (!FEATURE_FLAGS.cards) notFound();

    return (
        <Suspense fallback={<LoadingPage />}>
            <CardPackContent {...props} />
        </Suspense>
    );
}
