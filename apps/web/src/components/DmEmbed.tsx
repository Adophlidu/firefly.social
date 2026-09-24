'use client';

import { useSearchParams } from 'next/navigation.js';
import { memo, useEffect } from 'react';

import { resolveDmIframeSrc } from '#/helpers/dmIframe.js';
import { useBridgeFrameRef } from '#/hooks/useBridgeFrameRef.js';
import { invalidateDmCounters } from '#/hooks/useDmSession.js';

/**
 * Host wrapper for the standalone DM app (apps/dm), served same-origin through the `/dm-iframe`
 * rewrite. Unlike `ChatEmbed` this needs no postMessage protocol of its own: DM talks to the host
 * over the shared iframe-bridge RPC, whose `onRequest` side is mounted once in layout-body.
 *
 * The `?channel=` / `?to=` / `?tab=` deep links ride in on the iframe's `src`. Changing them
 * re-points `src`, which remounts the app — exactly what DM expects, since it reads those
 * parameters once at mount.
 */
export const DmEmbed = memo(function DmEmbed() {
    const searchParams = useSearchParams();
    const src = resolveDmIframeSrc(searchParams);
    const frameRef = useBridgeFrameRef('dm');

    // Reads happen inside the iframe's own query client, so the sidebar badge would keep showing
    // the pre-visit unread count until its 5-minute poll came round. Refresh it on the way out.
    useEffect(() => invalidateDmCounters, []);

    return (
        <div className="flex h-dvh w-full overflow-hidden bg-primaryBottom md:border-r md:border-line">
            {/* Frame titles name the embedded app, matching ChatEmbed's "Firefly Chat". */}
            <iframe key={src} ref={frameRef} title="Firefly Messages" src={src} className="size-full border-0" />
        </div>
    );
});
