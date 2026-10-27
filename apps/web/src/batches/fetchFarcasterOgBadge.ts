import { Source } from '@dimensiondev/enums';
import { createBatcher } from '@dimensiondev/utils/createBatcher';

import {
    FARCASTER_OG_BADGES_MAX_IDS,
    type FarcasterOgBadgeValue,
    getFarcasterOgBadges,
} from '#/providers/firefly/endpoint/getFarcasterOgBadges.js';

/** Which of the user's accounts bound to their Firefly account hold the Farcaster OG NFT. */
export enum FarcasterOgBadgeKind {
    Lens = 'lens',
    Farcaster = 'farcaster',
    Mixed = 'mixed',
}

export type FarcasterOgSource = Source.Lens | Source.Farcaster;

interface FarcasterOgBadgeQuery {
    source: FarcasterOgSource;
    /** Lens account address or Farcaster FID. */
    id: string;
}

const KIND_BY_VALUE: Record<FarcasterOgBadgeValue, FarcasterOgBadgeKind | null> = {
    none: null,
    'lens-only': FarcasterOgBadgeKind.Lens,
    'farcaster-only': FarcasterOgBadgeKind.Farcaster,
    both: FarcasterOgBadgeKind.Mixed,
};

// The endpoint lowercases Lens addresses in its response.
function makeKey(source: FarcasterOgSource, id: string) {
    return `${source}:${source === Source.Lens ? id.toLowerCase() : id}`;
}

async function fetcher(payloads: FarcasterOgBadgeQuery[]): Promise<Record<string, FarcasterOgBadgeKind | null>> {
    if (payloads.length === 0) return {};

    const lensIds = payloads.filter((x) => x.source === Source.Lens).map((x) => x.id);
    const fcIds = payloads.filter((x) => x.source === Source.Farcaster).map((x) => x.id);
    const { lens, farcaster } = await getFarcasterOgBadges(lensIds, fcIds);

    return Object.fromEntries([
        ...lens.map((x) => [makeKey(Source.Lens, x.id), KIND_BY_VALUE[x.badge] ?? null]),
        ...farcaster.map((x) => [makeKey(Source.Farcaster, x.id), KIND_BY_VALUE[x.badge] ?? null]),
    ]);
}

const batchedFetch = createBatcher<FarcasterOgBadgeQuery, FarcasterOgBadgeKind | null>(
    'fetchFarcasterOgBadge',
    fetcher,
    {
        makeKey: (payload) => makeKey(payload.source, payload.id),
        size: FARCASTER_OG_BADGES_MAX_IDS,
        wait: 50,
        onMissing: () => null,
    },
);

/** Lookup the Farcaster OG badge of a Lens account or Farcaster user; concurrent calls share one request. */
export async function fetchFarcasterOgBadge(source: FarcasterOgSource, id: string) {
    return (await batchedFetch({ source, id })) ?? null;
}
