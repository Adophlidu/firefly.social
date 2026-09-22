import { PredictionPlatform } from '@dimensiondev/enums';
import type { LayoutProps, SearchProps } from '@dimensiondev/types';
import type { Metadata } from 'next';
import { Suspense } from 'react';

import LoadingPage from '#/app/[locale]/(normal)/(detail)/opinion/event/[id]/loading.js';
import { PredictionEventDetailContent } from '#/components/Prediction/PredictionEventDetailContent.js';
import { getPredictionEventPageMetadata } from '#/providers/firefly/metadata/getPredictionEventPageMetadata.js';

type Props = LayoutProps<{
    id: string;
    locale: string;
}> &
    SearchProps<{
        type: 'multi' | string;
    }>;

export async function generateMetadata(props: Props): Promise<Metadata> {
    const [{ id, locale }, { type }] = await Promise.all([props.params, props.searchParams]);

    return getPredictionEventPageMetadata({
        id,
        isMutil: type === 'multi',
        locale,
        platform: PredictionPlatform.Opinion,
        pathname: `/opinion/event/${id}${type ? `?type=${type}` : ''}`,
        type,
    });
}

async function OpinionEventContent(props: Props) {
    const [{ id, locale }, { type }] = await Promise.all([props.params, props.searchParams]);

    return (
        <PredictionEventDetailContent
            id={id}
            isMutil={type === 'multi'}
            locale={locale}
            platform={PredictionPlatform.Opinion}
        />
    );
}

export default function OpinionEventPage(props: Props) {
    return (
        <Suspense fallback={<LoadingPage />}>
            <OpinionEventContent {...props} />
        </Suspense>
    );
}
