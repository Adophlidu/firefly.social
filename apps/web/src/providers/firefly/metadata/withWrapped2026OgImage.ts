import { SITE_URL } from '@dimensiondev/envs/web';
import type { Metadata } from 'next';
import urlcat from 'urlcat';

import { wrapped2026OgImagePath } from '#/helpers/wrapped2026Og.js';

/** Point a wrapped-2026 event share card at the server-rendered image for this account. */
export function withWrapped2026OgImage(metadata: Metadata, name: string, uid: string | null): Metadata {
    if (name !== 'wrapped-2026' || !uid) return metadata;
    const image = urlcat(SITE_URL, wrapped2026OgImagePath(uid));
    return {
        ...metadata,
        openGraph: {
            ...metadata.openGraph,
            images: [image],
        },
        twitter: {
            ...metadata.twitter,
            images: [image],
        },
    };
}
