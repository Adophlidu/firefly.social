import { PredictionPlatform } from '@dimensiondev/enums';
import type { LayoutProps, SearchProps } from '@dimensiondev/types';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation.js';
import { Suspense } from 'react';

import LoadingPage from '#/app/[locale]/(normal)/(detail)/polymarket/event/[id]/loading.js';
import { PredictionEventDetailContent } from '#/components/Prediction/PredictionEventDetailContent.js';
import { getPolymarketEventPageData } from '#/providers/firefly/metadata/getPolymarketEventPageData.js';
import { getPredictionEventPageMetadata } from '#/providers/firefly/metadata/getPredictionEventPageMetadata.js';

type Props = LayoutProps<{ id: string; locale: string }> & SearchProps<{ type: 'multi' | string }>;

// generateMetadata must live on the page: Next.js never passes searchParams to layouts.
export async function generateMetadata(props: Props): Promise<Metadata> {
    const [{ id, locale }, { type }] = await Promise.all([props.params, props.searchParams]);
    const isMutil = type === 'multi';

    return getPredictionEventPageMetadata({
        id,
        isMutil,
        locale,
        platform: PredictionPlatform.Polymarket,
        pathname: `/polymarket/event/${id}`,
        type,
    });
}

async function PolymarketEventContent(props: Props) {
    const { id, locale } = await props.params;
    const { type } = await props.searchParams;
    const isMutil = type === 'multi';
    const { event } = await getPolymarketEventPageData(id, isMutil, locale);

    if (!event) notFound();

    return (
        <PredictionEventDetailContent
            event={event}
            id={id}
            isMutil={isMutil}
            locale={locale}
            platform={PredictionPlatform.Polymarket}
        />
    );
}

export default function PolymarketEventPage(props: Props) {
    return (
        <Suspense fallback={<LoadingPage />}>
            <PolymarketEventContent {...props} />
        </Suspense>
    );
}
