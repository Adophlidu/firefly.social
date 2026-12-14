import { Loading } from '@dimensiondev/ui/Loading';
import { msg } from '@lingui/core/macro';
import { notFound } from 'next/navigation.js';
import { Suspense } from 'react';

import { CardsHomePage } from '#/components/Cards/Home/CardsHomePage.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export async function generateMetadata() {
    return createSiteMetadata('/cards', {
        title: await createPageTitleSSR(msg`Cards`),
    });
}

export default function Page() {
    if (!FEATURE_FLAGS.cards) notFound();

    return (
        <Suspense
            fallback={
                <div className="flex h-dvh items-center justify-center">
                    <Loading />
                </div>
            }
        >
            <CardsHomePage />
        </Suspense>
    );
}
