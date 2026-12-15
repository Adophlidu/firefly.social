import { campaign } from '#/app/wrapped-2026/campaign.js';

/** Jira's order for the @-a-friend picker: X, then Lens, Farcaster, Bluesky. */
export const FRIEND_PLATFORMS = ['twitter', 'lens', 'farcaster', 'bsky'] as const;

export type FriendPlatform = (typeof FRIEND_PLATFORMS)[number];

export interface Friend {
    platform: FriendPlatform;
    /** X rest id, Lens address, Farcaster fid or Bluesky did. */
    id: string;
    handle: string;
    name: string;
    avatar: string | null;
}

/** First page of each platform; the picker filters what is loaded. */
const PAGE_SIZE = 50;

/** The parts of `/v2/accountConnection` that name the user's own account on each platform. */
interface Connections {
    twitter?: { connected?: Array<{ id: string }> };
    lens?: { connected?: Array<{ lens?: Array<{ id: string }> }> };
    farcaster?: { connected?: Array<{ fid: number | string }> };
    bsky?: { connected?: Array<{ id: string }> };
}

interface KooUser {
    rest_id?: string;
    __typename?: string;
    core?: { name?: string; screen_name?: string };
    avatar?: { image_url?: string };
    legacy?: { name?: string; screen_name?: string; profile_image_url_https?: string };
}

interface KooEntry {
    content?: { entryType?: string; itemContent?: { user_results?: { result?: KooUser } } };
}

interface KooTimeline {
    timeline?: { instructions?: Array<{ entry?: KooEntry; entries?: KooEntry[] }> };
    instructions?: Array<{ entry?: KooEntry; entries?: KooEntry[] }>;
}

function compactFriends(friends: Array<Friend | null>) {
    return friends.filter((friend): friend is Friend => !!friend?.handle);
}

/** X followings through Firefly's KooSocial proxy, as apps/web reads them. */
async function fetchTwitterFollowings(userId: string, signal?: AbortSignal): Promise<Friend[]> {
    const envelope = await campaign.requestFireflyApi<{ error?: boolean | string; result?: KooTimeline }>(
        '/v1/twitter/followings',
        { query: { user: userId, count: PAGE_SIZE }, signal },
    );
    if (envelope.error || !envelope.result) return [];
    const instructions = envelope.result.timeline?.instructions ?? envelope.result.instructions ?? [];
    const entries = instructions.flatMap((instruction) => [
        ...(instruction.entry ? [instruction.entry] : []),
        ...(instruction.entries ?? []),
    ]);
    return compactFriends(
        entries.map((entry) => {
            if (entry.content?.entryType === 'TimelineTimelineModule') return null;
            const user = entry.content?.itemContent?.user_results?.result;
            if (!user?.rest_id || user.__typename === 'UserUnavailable') return null;
            const handle = user.core?.screen_name ?? user.legacy?.screen_name ?? '';
            return {
                platform: 'twitter',
                id: user.rest_id,
                handle,
                name: user.core?.name ?? user.legacy?.name ?? handle,
                avatar: user.avatar?.image_url ?? user.legacy?.profile_image_url_https ?? null,
            };
        }),
    );
}

async function fetchFarcasterFollowings(fid: string, signal?: AbortSignal): Promise<Friend[]> {
    type User = { fid: number | string; username?: string; display_name?: string | null; pfp?: string };
    const page = await campaign.requestFireflyApi<{ items?: User[]; list?: User[] } | null>(
        '/v3/farcaster-hub/followings',
        { query: { fid, size: PAGE_SIZE, sourceFid: fid }, allowNullData: true, signal },
    );
    return compactFriends(
        (page?.items ?? page?.list ?? []).map((user) => ({
            platform: 'farcaster',
            id: String(user.fid),
            handle: user.username ?? '',
            name: user.display_name || user.username || '',
            avatar: user.pfp || null,
        })),
    );
}

const LENS_FOLLOWING_QUERY = `
    query WrappedFollowing($request: FollowingRequest!) {
        following(request: $request) {
            items {
                following {
                    address
                    username(request: { autoResolve: true }) {
                        localName
                    }
                    metadata {
                        name
                        picture
                    }
                }
            }
        }
    }
`;

/** Lens following is public: the Lens API answers it without a session. */
async function fetchLensFollowings(address: string, signal?: AbortSignal): Promise<Friend[]> {
    type Account = {
        address: string;
        username?: { localName?: string } | null;
        metadata?: { name?: string | null; picture?: string | null } | null;
    };
    const response = await fetch('https://api.lens.xyz/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            operationName: 'WrappedFollowing',
            query: LENS_FOLLOWING_QUERY,
            variables: { request: { account: address, pageSize: 'FIFTY' } },
        }),
        signal,
    });
    if (!response.ok) throw new Error(`Lens following failed: ${response.status}`);
    const json = (await response.json()) as { data?: { following?: { items?: Array<{ following: Account }> } } };
    return compactFriends(
        (json.data?.following?.items ?? []).map(({ following }) => {
            const handle = following.username?.localName ?? '';
            return {
                platform: 'lens',
                id: following.address,
                handle,
                name: following.metadata?.name || handle,
                avatar: following.metadata?.picture || null,
            };
        }),
    );
}

/** Bluesky follows are public on the AppView, no session needed. */
async function fetchBskyFollowings(did: string, signal?: AbortSignal): Promise<Friend[]> {
    type Follow = { did: string; handle: string; displayName?: string; avatar?: string };
    const url = new URL('https://public.api.bsky.app/xrpc/app.bsky.graph.getFollows');
    url.searchParams.set('actor', did);
    url.searchParams.set('limit', String(PAGE_SIZE));
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Bluesky follows failed: ${response.status}`);
    const json = (await response.json()) as { follows?: Follow[] };
    return compactFriends(
        (json.follows ?? []).map((follow) => ({
            platform: 'bsky',
            id: follow.did,
            handle: follow.handle,
            name: follow.displayName || follow.handle,
            avatar: follow.avatar || null,
        })),
    );
}

/**
 * Who the signed-in user follows on every platform bound to their Firefly account, in
 * {@link FRIEND_PLATFORMS} order. A platform that fails is left out while another loads; it
 * throws only when every bound platform failed, so `[]` really means "follows no one".
 */
export async function fetchFriends(signal?: AbortSignal): Promise<Friend[]> {
    const connections = await campaign.requestFireflyApi<Connections>('/v2/accountConnection', { signal });
    const twitterId = connections.twitter?.connected?.[0]?.id;
    const lensAddress = connections.lens?.connected?.flatMap((item) => item.lens ?? [])[0]?.id;
    const fid = connections.farcaster?.connected?.[0]?.fid;
    const did = connections.bsky?.connected?.[0]?.id;

    const requests = [
        twitterId ? fetchTwitterFollowings(twitterId, signal) : null,
        lensAddress ? fetchLensFollowings(lensAddress, signal) : null,
        fid !== undefined ? fetchFarcasterFollowings(String(fid), signal) : null,
        did ? fetchBskyFollowings(did, signal) : null,
    ].filter((request) => request !== null);
    const results = await Promise.allSettled(requests);
    const loaded = results.filter((result) => result.status === 'fulfilled');
    if (results.length > 0 && loaded.length === 0) throw new Error('Could not load any following list');
    return loaded.flatMap((result) => result.value);
}
