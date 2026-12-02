import { Loading } from '@dimensiondev/ui/Loading';
import { msg } from '@lingui/core/macro';
import { notFound } from 'next/navigation.js';
import { Suspense } from 'react';

import { DmEmbed } from '#/components/DmEmbed.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export async function generateMetadata() {
    return createSiteMetadata('/messages', {
        title: await createPageTitleSSR(msg`Messages`),
    });
}

const fallback = (
    <div className="flex h-dvh min-h-0 w-full items-center justify-center overflow-hidden bg-primaryBottom">
        <Loading />
    </div>
);

/**
 * `FEATURE_FLAGS.messages` (`NEXT_PUBLIC_DM`) is the single switch for DM: it opens the
 * `/dm-iframe` rewrite (see proxy/handlers/disabledRoutes.ts) and decides that this route embeds
 * the standalone app served through it. With the flag off, the route 404s.
 *
 * `DmEmbed` reads the URL's search params (`?channel=` / `?to=` / `?tab=`), so it needs the
 * Suspense boundary: with `cacheComponents` on, a `useSearchParams` call that is not suspended
 * fails the build's prerender of this route.
 */
export default function Page() {
    if (!FEATURE_FLAGS.messages) notFound();

    return (
        <Suspense fallback={fallback}>
            <DmEmbed />
        </Suspense>
    );
}
