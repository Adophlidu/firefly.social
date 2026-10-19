import { FIREFLY_ROOT_URL } from '@dimensiondev/constants/static';

export interface SocialProfileCounts {
    followerCount?: number;
    followingCount?: number;
}

export interface FarcasterCountsQuery {
    fid?: string;
    handle?: string;
}

/** Farcaster counts are optional on the card. Look them up only when the payload left one out. */
export function farcasterCountsQuery(data: {
    source: string;
    id?: string;
    handle: string;
    followerCount?: number;
    followingCount?: number;
}): FarcasterCountsQuery | null {
    if (data.source !== 'farcaster') return null;
    if (data.followerCount !== undefined && data.followingCount !== undefined) return null;
    if (data.id && /^\d+$/.test(data.id)) return { fid: data.id };
    return { handle: data.handle };
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toCount(value: unknown): number | undefined {
    return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : undefined;
}

/** Reads `followers` / `following` from a Firefly hub profile envelope. */
export function parseFarcasterProfileCounts(body: unknown): SocialProfileCounts | null {
    if (!isRecord(body)) return null;
    const data = isRecord(body.data) ? body.data : body;
    const followerCount = toCount(data.followers);
    const followingCount = toCount(data.following);
    if (followerCount === undefined && followingCount === undefined) return null;
    return { followerCount, followingCount };
}

/**
 * The hub returns `followers` and `following` as 0 unless `needFollowingCount` is set.
 * Chat asks for them here so the agent does not.
 */
export async function fetchFarcasterProfileCounts(
    query: FarcasterCountsQuery,
    signal?: AbortSignal,
): Promise<SocialProfileCounts | null> {
    const url = new URL('/v2/farcaster-hub/user/profile', FIREFLY_ROOT_URL);
    if (query.fid) url.searchParams.set('fid', query.fid);
    if (query.handle) url.searchParams.set('handle', query.handle);
    url.searchParams.set('needFollowingCount', 'true');

    const response = await fetch(url, { signal });
    if (!response.ok) return null;
    return parseFarcasterProfileCounts(await response.json());
}
