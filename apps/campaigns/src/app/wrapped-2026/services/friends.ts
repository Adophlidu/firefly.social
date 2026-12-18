import { isEmbedded } from '@dimensiondev/campaign/bridge/isEmbedded';
import { requestNativeBridge } from '@dimensiondev/campaign/bridge/requestNativeBridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';
import { parseJson } from '@dimensiondev/utils/parseJson';
import { timeout } from '@dimensiondev/utils/timeout';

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

/** Per platform and page; the picker loads the next page as the list scrolls. */
const PAGE_SIZE = 50;

/** One page of one platform's following list, with the cursor of the next page if there is one. */
interface PlatformPage {
    friends: Friend[];
    cursor?: string;
}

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

interface KooEnvelope {
    error?: boolean | string;
    result?: KooTimeline;
    cursor?: { bottom?: string };
}

interface KooTimeline {
    timeline?: { instructions?: Array<{ entry?: KooEntry; entries?: KooEntry[] }> };
    instructions?: Array<{ entry?: KooEntry; entries?: KooEntry[] }>;
}

function compactFriends(friends: Array<Friend | null>) {
    return friends.filter((friend): friend is Friend => !!friend?.handle);
}

/** X followings through Firefly's KooSocial proxy, as apps/web reads them. */
async function fetchTwitterFollowings(userId: string, cursor?: string, signal?: AbortSignal): Promise<PlatformPage> {
    const envelope = await campaign.requestFireflyApi<KooEnvelope>('/v1/twitter/followings', {
        query: { user: userId, count: PAGE_SIZE, cursor },
        signal,
    });
    if (envelope.error || !envelope.result) return { friends: [] };
    const instructions = envelope.result.timeline?.instructions ?? envelope.result.instructions ?? [];
    const entries = instructions.flatMap((instruction) => [
        ...(instruction.entry ? [instruction.entry] : []),
        ...(instruction.entries ?? []),
    ]);
    const friends = compactFriends(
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
    // X timelines keep handing out a bottom cursor; an empty page is the end.
    return { friends, cursor: friends.length ? envelope.cursor?.bottom || undefined : undefined };
}

async function fetchFarcasterFollowings(fid: string, cursor?: string, signal?: AbortSignal): Promise<PlatformPage> {
    type User = { fid: number | string; username?: string; display_name?: string | null; pfp?: string };
    type Page = { items?: User[]; list?: User[]; nextCursor?: string | null; next_cursor?: string | null };
    const page = await campaign.requestFireflyApi<Page | null>('/v3/farcaster-hub/followings', {
        query: { fid, size: PAGE_SIZE, sourceFid: fid, cursor },
        allowNullData: true,
        signal,
    });
    const friends = compactFriends(
        (page?.items ?? page?.list ?? []).map((user) => ({
            platform: 'farcaster',
            id: String(user.fid),
            handle: user.username ?? '',
            name: user.display_name || user.username || '',
            avatar: user.pfp || null,
        })),
    );
    return { friends, cursor: page?.nextCursor || page?.next_cursor || undefined };
}

const LENS_FOLLOWING_QUERY = `
    query WrappedFollowing($request: FollowingRequest!) {
        following(request: $request) {
            pageInfo {
                next
            }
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
async function fetchLensFollowings(address: string, cursor?: string, signal?: AbortSignal): Promise<PlatformPage> {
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
            variables: { request: { account: address, pageSize: 'FIFTY', ...(cursor ? { cursor } : {}) } },
        }),
        signal,
    });
    if (!response.ok) throw new Error(`Lens following failed: ${response.status}`);
    const json = (await response.json()) as {
        data?: { following?: { items?: Array<{ following: Account }>; pageInfo?: { next?: string | null } } };
    };
    const friends = compactFriends(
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
    return { friends, cursor: json.data?.following?.pageInfo?.next || undefined };
}

/** Bluesky follows are public on the AppView, no session needed. */
async function fetchBskyFollowings(did: string, cursor?: string, signal?: AbortSignal): Promise<PlatformPage> {
    type Follow = { did: string; handle: string; displayName?: string; avatar?: string };
    const url = new URL('https://public.api.bsky.app/xrpc/app.bsky.graph.getFollows');
    url.searchParams.set('actor', did);
    url.searchParams.set('limit', String(PAGE_SIZE));
    if (cursor) url.searchParams.set('cursor', cursor);
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Bluesky follows failed: ${response.status}`);
    const json = (await response.json()) as { follows?: Follow[]; cursor?: string };
    const friends = compactFriends(
        (json.follows ?? []).map((follow) => ({
            platform: 'bsky',
            id: follow.did,
            handle: follow.handle,
            name: follow.displayName || follow.handle,
            avatar: follow.avatar || null,
        })),
    );
    return { friends, cursor: json.cursor || undefined };
}

/** The user's own account id on each currently logged-in platform. */
type FriendAccounts = Partial<Record<FriendPlatform, string>>;

/** Where the next page of each platform starts; a platform with no more pages is absent. */
type FriendCursors = Partial<Record<FriendPlatform, string>>;

export interface FriendsPageParam {
    accounts: FriendAccounts;
    cursors: FriendCursors;
}

export interface FriendsPage {
    friends: Friend[];
    /** The next page to load, or null at the end of every list. */
    next: FriendsPageParam | null;
}

const FETCHERS: Record<
    FriendPlatform,
    (account: string, cursor: string | undefined, signal?: AbortSignal) => Promise<PlatformPage>
> = {
    twitter: fetchTwitterFollowings,
    lens: fetchLensFollowings,
    farcaster: fetchFarcasterFollowings,
    bsky: fetchBskyFollowings,
};

const PROFILE_STORAGE_KEYS: Record<FriendPlatform, string> = {
    twitter: 'twitter-state',
    lens: 'lens-state',
    farcaster: 'farcaster-state',
    bsky: 'bsky-state',
};

/** Reserved auto-created `ff-<uid>` Lens handle owned by FireflyLens, not a user Lens login. */
const INTERNAL_LENS_HANDLE_RE = /^(?:lens\/)?ff[1-9]?-\d{9,}(?:\.lens)?$/i;

const NATIVE_PROBE_TIMEOUT_MS = 3 * 1000;

interface PersistedProfileStore {
    state?: {
        currentProfile?: {
            profileId?: unknown;
            handle?: unknown;
        } | null;
        currentProfileSession?: unknown;
    };
}

function isNativeHost(): boolean {
    return !isEmbedded() && nativeBridgeProvider.supported;
}

function readNonEmptyString(value: unknown): string | undefined {
    return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

/**
 * Reads the currently logged-in account id for `platform` from apps/web's same-origin
 * persisted profile store (`*-state` in `localStorage`).
 */
function readWebLoggedInProfileId(platform: FriendPlatform): string | undefined {
    if (typeof localStorage === 'undefined') return undefined;

    let raw: string | null;
    try {
        raw = localStorage.getItem(PROFILE_STORAGE_KEYS[platform]);
    } catch {
        return undefined;
    }
    if (!raw) return undefined;

    const parsed = parseJson<PersistedProfileStore>(raw);
    const session = readNonEmptyString(parsed?.state?.currentProfileSession);
    const profileId = readNonEmptyString(parsed?.state?.currentProfile?.profileId);
    if (!session || !profileId) return undefined;

    if (platform === 'lens') {
        const handle = readNonEmptyString(parsed?.state?.currentProfile?.handle);
        if (handle && INTERNAL_LENS_HANDLE_RE.test(handle)) return undefined;
    }

    return profileId;
}

/** Logged-in social accounts read from apps/web's persisted profile stores. */
export function readWebLoggedInAccounts(): FriendAccounts {
    const accounts: FriendAccounts = {};
    for (const platform of FRIEND_PLATFORMS) {
        const profileId = readWebLoggedInProfileId(platform);
        if (profileId) accounts[platform] = profileId;
    }
    return accounts;
}

/** Cache-key segment for React Query so web provider logins/logouts bust the friend list cache. */
export function getLoggedInAccountsKey(): string {
    if (isNativeHost()) return 'native';
    const accounts = readWebLoggedInAccounts();
    return FRIEND_PLATFORMS.map((platform) => `${platform}:${accounts[platform] ?? ''}`).join('|');
}

async function fetchBoundAccounts(signal?: AbortSignal): Promise<FriendAccounts> {
    const connections = await campaign.requestFireflyApi<Connections>('/v2/accountConnection', { signal });
    const fid = connections.farcaster?.connected?.[0]?.fid;
    return {
        twitter: connections.twitter?.connected?.[0]?.id,
        lens: connections.lens?.connected?.flatMap((item) => item.lens ?? [])[0]?.id,
        farcaster: fid === undefined ? undefined : String(fid),
        bsky: connections.bsky?.connected?.[0]?.id,
    };
}

async function fetchNativeLoggedInAccounts(signal?: AbortSignal): Promise<FriendAccounts> {
    const bound = await fetchBoundAccounts(signal);
    const boundPlatforms = FRIEND_PLATFORMS.filter((platform) => bound[platform] !== undefined);
    if (boundPlatforms.length === 0) return {};

    const supportedMethods = await timeout(
        requestNativeBridge(SupportedMethod.GET_SUPPORTED_METHODS, {}),
        NATIVE_PROBE_TIMEOUT_MS,
    ).catch(() => null);
    if (!supportedMethods?.includes(SupportedMethod.IS_PLATFORM_LOGIN)) {
        return bound;
    }

    const checks = await Promise.allSettled(
        boundPlatforms.map((platform) =>
            timeout(requestNativeBridge(SupportedMethod.IS_PLATFORM_LOGIN, { platform }), NATIVE_PROBE_TIMEOUT_MS),
        ),
    );

    const accounts: FriendAccounts = {};
    boundPlatforms.forEach((platform, index) => {
        const check = checks[index];
        if (check?.status === 'fulfilled' && check.value === 'true') {
            accounts[platform] = bound[platform];
        }
    });
    return accounts;
}

async function fetchAccounts(signal?: AbortSignal): Promise<FriendAccounts> {
    if (isNativeHost()) {
        return fetchNativeLoggedInAccounts(signal);
    }
    return readWebLoggedInAccounts();
}

/**
 * One page of who the signed-in user follows on every platform they are currently logged into;
 * `param` null is the first page. A platform that fails is left out while another loads; the
 * first page throws only when every logged-in platform failed, so no friends really means "follows no one".
 */
export async function fetchFriendsPage(param: FriendsPageParam | null, signal?: AbortSignal): Promise<FriendsPage> {
    const accounts = param?.accounts ?? (await fetchAccounts(signal));
    const platforms = FRIEND_PLATFORMS.filter((platform) =>
        param ? param.cursors[platform] !== undefined : accounts[platform] !== undefined,
    );
    const results = await Promise.allSettled(
        platforms.map((platform) => FETCHERS[platform](accounts[platform]!, param?.cursors[platform], signal)),
    );
    if (!param && results.length > 0 && results.every((result) => result.status === 'rejected')) {
        throw new Error('Could not load any following list');
    }

    const cursors: FriendCursors = {};
    const friends = results.flatMap((result, index) => {
        if (result.status === 'rejected') return [];
        if (result.value.cursor) cursors[platforms[index]] = result.value.cursor;
        return result.value.friends;
    });
    return { friends, next: Object.keys(cursors).length ? { accounts, cursors } : null };
}
