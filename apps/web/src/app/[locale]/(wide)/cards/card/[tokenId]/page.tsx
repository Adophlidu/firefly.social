import type { LayoutProps } from '@dimensiondev/types';
import { msg } from '@lingui/core/macro';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation.js';
import { Suspense } from 'react';

import LoadingPage from '#/app/[locale]/(wide)/cards/card/[tokenId]/loading.js';
import { CardDetailPage } from '#/components/Cards/Card/CardDetailPage.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { getCardPageData } from '#/providers/firefly/cards/getCardPageData.js';

// The (wide) shell reads the pathname in client components (the sidebar), which cannot be
// prerendered for a dynamic segment; block like the perps market page instead of suspending
// the whole application.
export const instant = false;

type Props = LayoutProps<{ tokenId: string; locale: string }>;

export async function generateMetadata(props: Props): Promise<Metadata> {
    const { tokenId } = await props.params;
    const pathname = `/cards/card/${encodeURIComponent(tokenId)}`;
    const { card } = await getCardPageData(tokenId);

    if (!card) {
        return createSiteMetadata(pathname, { title: await createPageTitleSSR(msg`Cards`) });
    }

    const { collectible } = card;
    // Only override what the card provides; createSiteMetadata fills in the site defaults.
    const shared = {
        title: collectible.name,
        ...(collectible.setName ? { description: collectible.setName } : {}),
        ...(collectible.frontImageUrl ? { images: [collectible.frontImageUrl] } : {}),
    };

    return createSiteMetadata(pathname, {
        title: shared.title,
        ...(shared.description ? { description: shared.description } : {}),
        openGraph: { type: 'website', ...shared },
        twitter: { card: 'summary_large_image', ...shared },
    });
}

async function CardContent(props: Props) {
    const { tokenId } = await props.params;
    if (!tokenId) notFound();

    const { card, notFound: missing } = await getCardPageData(tokenId);
    if (missing) notFound();

    return <CardDetailPage tokenId={tokenId} initialCard={card} />;
}

export default function Page(props: Props) {
    if (!FEATURE_FLAGS.cards) notFound();

    return (
        <Suspense fallback={<LoadingPage />}>
            <CardContent {...props} />
        </Suspense>
    );
}
