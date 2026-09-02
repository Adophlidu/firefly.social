import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { Loading } from '@dimensiondev/ui/Loading';
import { notFound } from 'next/navigation.js';
import { Suspense } from 'react';

import { DirectMessages } from '#/components/DirectMessages/DirectMessages.js';
import { DmEmbed } from '#/components/DmEmbed.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';

const fallback = (
    <div className="flex h-dvh min-h-0 w-full items-center justify-center overflow-hidden bg-primaryBottom md:border-r md:border-line">
        <Loading />
    </div>
);

/**
 * How the two flags compose:
 *
 * - `NEXT_PUBLIC_DM` is the switch for the standalone DM app. It already opens the `/dm-iframe`
 *   rewrite (see proxy/handlers/disabledRoutes.ts), and here it decides that `/messages` embeds
 *   that app — so one flag turns on both halves of the embed, and it is self-sufficient: it does
 *   not also require the legacy flag, which Phase 4 deletes.
 * - `FEATURE_FLAGS.messages` (`NEXT_PUBLIC_PERPS_DM`) keeps gating the in-app implementation that
 *   stays here as the rollback path, plus the in-app entry points (sidebar, profile actions).
 *
 * With neither on, the route 404s exactly as before.
 *
 * Both branches read the URL's search params (`?channel=` / `?to=`), so both need the Suspense
 * boundary: with `cacheComponents` on, a `useSearchParams` call that is not suspended fails the
 * build's prerender of this route.
 */
export default function Page() {
    if (envs.external.NEXT_PUBLIC_DM === STATUS.Enabled)
        return (
            <Suspense fallback={fallback}>
                <DmEmbed />
            </Suspense>
        );

    if (!FEATURE_FLAGS.messages) notFound();

    return (
        <Suspense fallback={fallback}>
            <DirectMessages />
        </Suspense>
    );
}
