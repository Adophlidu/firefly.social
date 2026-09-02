'use client';

import { useSearchParams } from 'next/navigation.js';
import { memo } from 'react';

// Slash-less, matching the rewrite key in .next-config/rewrite.config.json: a trailing slash
// costs the iframe a 308 redirect on every (re)mount before the rewrite even applies.
const DM_IFRAME_PATH = '/dm-iframe';

/** Deep links the DM app opens with. Everything else on this page's URL stays with the host. */
const FORWARDED_PARAMS = ['channel', 'to'] as const;

/** The single read the src builder needs, so Next's read-only search params fit as well. */
interface SearchParamsLike {
    get: (key: string) => string | null;
}

export function resolveDmIframeSrc(searchParams: SearchParamsLike): string {
    const forwarded = new URLSearchParams();
    for (const key of FORWARDED_PARAMS) {
        const value = searchParams.get(key)?.trim();
        if (value) forwarded.set(key, value);
    }

    const search = forwarded.toString();
    return search ? `${DM_IFRAME_PATH}?${search}` : DM_IFRAME_PATH;
}

/**
 * Host wrapper for the standalone DM app (apps/dm), served same-origin through the `/dm-iframe`
 * rewrite. Unlike `ChatEmbed` this needs no postMessage protocol of its own: DM talks to the host
 * over the shared iframe-bridge RPC, whose `onRequest` side is mounted once in layout-body.
 *
 * The `?channel=` / `?to=` deep links ride in on the iframe's `src`. Changing them re-points `src`,
 * which remounts the app — exactly what DM expects, since it reads those parameters once at mount.
 */
export const DmEmbed = memo(function DmEmbed() {
    const searchParams = useSearchParams();
    const src = resolveDmIframeSrc(searchParams);

    return (
        <div className="flex h-dvh w-full overflow-hidden bg-primaryBottom md:border-r md:border-line">
            {/* Frame titles name the embedded app, matching ChatEmbed's "Firefly Chat". */}
            <iframe key={src} title="Firefly Messages" src={src} className="size-full border-0" />
        </div>
    );
});
