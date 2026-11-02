import { FIREFLY_NITTER_URL, FIREFLY_ROOT_URL, IPFS_GATEWAY, SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

import { fetchArticleCard } from '#/articleCardFetch.js';
import { fireflyLinkKey, type FireflyLinkTarget, shortAddress } from '#/fireflyLinkData.js';
import { fetchPredictionEvent } from '#/predictionEventFetch.js';
import { fetchPredictionTrader } from '#/predictionTraderFetch.js';
import { fetchTokenCard } from '#/tokenCardFetch.js';
import { fetchTransactionCard } from '#/transactionCardFetch.js';
import { parseWalletProfileInfo } from '#/walletCardData.js';

const BSKY_APPVIEW_URL = 'https://public.api.bsky.app';
const LENS_API_URL = 'https://api.lens.xyz/graphql';
const GROVE_STORAGE_URL = 'https://api.grove.storage';
const EXCERPT_LENGTH = 80;

/** Display data for a link chip, fetched from Firefly for the entity the URL names. */
export interface FireflyLinkDisplay {
    primary: string;
    secondary?: string;
    image?: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function str(value: unknown): string | undefined {
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}

function httpsUrl(value: unknown): string | undefined {
    const url = str(value);
    return url?.startsWith('https://') ? url : undefined;
}

function excerpt(text: unknown): string | undefined {
    const value = str(text)?.replace(/\s+/g, ' ');
    if (!value) return undefined;
    return value.length > EXCERPT_LENGTH ? `${value.slice(0, EXCERPT_LENGTH)}…` : value;
}

async function getJson(url: URL, signal?: AbortSignal): Promise<unknown> {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Link request failed (${response.status})`);
    return response.json();
}

function fireflyData(body: unknown): Record<string, unknown> | null {
    if (!isPlainObject(body)) return null;
    return isPlainObject(body.data) ? body.data : null;
}

/** `{did}_{rkey}` (the Firefly Bluesky id) → AT URI of the given collection. */
function bskyAtUri(id: string, collection: string): string | null {
    const [did, rkey] = id.split('_');
    if (!did || !rkey) return null;
    return `at://did:plc:${did}/${collection}/${rkey}`;
}

async function fetchFarcasterProfile(handle: string, signal?: AbortSignal): Promise<FireflyLinkDisplay | null> {
    const url = new URL('/v3/farcaster-hub/user/profile', FIREFLY_ROOT_URL);
    url.searchParams.set(/^\d+$/.test(handle) ? 'fid' : 'handle', handle);
    const data = fireflyData(await getJson(url, signal));
    if (!data) return null;
    const username = str(data.username) ?? handle;
    return { primary: str(data.display_name) ?? username, secondary: `@${username}`, image: httpsUrl(data.pfp) };
}

async function fetchBskyProfile(handle: string, signal?: AbortSignal): Promise<FireflyLinkDisplay | null> {
    const url = new URL('/xrpc/app.bsky.actor.getProfile', BSKY_APPVIEW_URL);
    url.searchParams.set('actor', handle);
    const data = await getJson(url, signal);
    if (!isPlainObject(data)) return null;
    const name = str(data.handle) ?? handle;
    return { primary: str(data.displayName) ?? name, secondary: `@${name}`, image: httpsUrl(data.avatar) };
}

/** Nitter's `/pic/` proxy, as apps/web uses it: pbs.twimg.com blocks hotlinking from some origins. */
function nitterPicUrl(value: unknown): string | undefined {
    const pic = str(value)
        ?.replace(/^https:\/\//, '')
        .replace(/^pbs\.twimg\.com\//, '');
    return pic ? `${FIREFLY_NITTER_URL}/pic/${encodeURIComponent(pic)}` : undefined;
}

function xUserDisplay(user: Record<string, unknown>, fallbackHandle?: string) {
    const username = str(user.username) ?? fallbackHandle;
    const name = str(user.fullname) ?? username;
    return name ? { name, username, image: nitterPicUrl(user.userPic) } : null;
}

async function fetchXProfile(handle: string, signal?: AbortSignal): Promise<FireflyLinkDisplay | null> {
    const url = new URL(`/api/${encodeURIComponent(handle.toLowerCase())}/profile`, FIREFLY_NITTER_URL);
    const data = fireflyData(await getJson(url, signal));
    const user = data && isPlainObject(data.user) ? xUserDisplay(data.user, handle) : null;
    if (!user) return null;
    return { primary: user.name, secondary: `@${user.username}`, image: user.image };
}

async function fetchXPost(id: string, signal?: AbortSignal): Promise<FireflyLinkDisplay | null> {
    // Nitter ignores the screen name segment of a status route.
    const url = new URL(`/api/web/status/${encodeURIComponent(id)}`, FIREFLY_NITTER_URL);
    const data = fireflyData(await getJson(url, signal));
    const tweet = data && isPlainObject(data.tweet) ? data.tweet : null;
    if (!tweet || tweet.available === false) return null;
    const user = isPlainObject(tweet.user) ? xUserDisplay(tweet.user) : null;
    if (!user) return null;
    return { primary: user.name, secondary: excerpt(tweet.text), image: user.image };
}

/** Lens metadata URIs (`lens://`, `ipfs://`) → https. */
function lensImageUrl(value: unknown): string | undefined {
    const uri = str(value);
    if (!uri) return undefined;
    if (uri.startsWith('lens://')) return `${GROVE_STORAGE_URL}/${uri.slice('lens://'.length)}`;
    if (uri.startsWith('ipfs://')) return `${IPFS_GATEWAY}${uri.replace(/^ipfs:\/\/(ipfs\/)?/, '')}`;
    return httpsUrl(uri);
}

async function lensQuery(
    query: string,
    variables: Record<string, unknown>,
    signal?: AbortSignal,
): Promise<Record<string, unknown> | null> {
    const response = await fetch(LENS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables }),
        signal,
    });
    if (!response.ok) throw new Error(`Link request failed (${response.status})`);
    return fireflyData(await response.json());
}

const LENS_ACCOUNT_FIELDS = 'address username { localName } metadata { name picture }';

function lensAccountDisplay(account: Record<string, unknown>) {
    const username = isPlainObject(account.username) ? str(account.username.localName) : undefined;
    const metadata = isPlainObject(account.metadata) ? account.metadata : {};
    const address = str(account.address);
    const name = str(metadata.name) ?? username ?? (address ? shortAddress(address) : undefined);
    return name ? { name, username, image: lensImageUrl(metadata.picture) } : null;
}

async function fetchLensProfile(handle: string, signal?: AbortSignal): Promise<FireflyLinkDisplay | null> {
    const request = /^0x[\da-f]{40}$/i.test(handle) ? { address: handle } : { username: { localName: handle } };
    const data = await lensQuery(
        `query FireflyLinkLensAccount($request: AccountRequest!) { account(request: $request) { ${LENS_ACCOUNT_FIELDS} } }`,
        { request },
        signal,
    );
    const account = data && isPlainObject(data.account) ? lensAccountDisplay(data.account) : null;
    if (!account) return null;
    return {
        primary: account.name,
        secondary: account.username ? `@${account.username}` : undefined,
        image: account.image,
    };
}

const LENS_CONTENT_TYPES = [
    'TextOnlyMetadata',
    'ArticleMetadata',
    'ImageMetadata',
    'VideoMetadata',
    'AudioMetadata',
    'LinkMetadata',
];

async function fetchLensPost(id: string, signal?: AbortSignal): Promise<FireflyLinkDisplay | null> {
    const content = LENS_CONTENT_TYPES.map((type) => `... on ${type} { content }`).join(' ');
    const data = await lensQuery(
        `query FireflyLinkLensPost($request: PostRequest!) { post(request: $request) { ... on Post { author { ${LENS_ACCOUNT_FIELDS} } metadata { ${content} } } } }`,
        { request: { post: id } },
        signal,
    );
    const post = data && isPlainObject(data.post) ? data.post : null;
    const author = post && isPlainObject(post.author) ? lensAccountDisplay(post.author) : null;
    if (!post || !author) return null;
    const metadata = isPlainObject(post.metadata) ? post.metadata : {};
    return { primary: author.name, secondary: excerpt(metadata.content), image: author.image };
}

async function fetchLensGroup(address: string, signal?: AbortSignal): Promise<FireflyLinkDisplay | null> {
    const data = await lensQuery(
        'query FireflyLinkLensGroup($request: GroupRequest!) { group(request: $request) { metadata { name icon } } }',
        { request: { group: address } },
        signal,
    );
    const group = data && isPlainObject(data.group) ? data.group : null;
    const metadata = group && isPlainObject(group.metadata) ? group.metadata : null;
    const name = metadata ? str(metadata.name) : undefined;
    if (!metadata || !name) return null;
    return { primary: name, image: lensImageUrl(metadata.icon) };
}

async function fetchFarcasterPost(hash: string, signal?: AbortSignal): Promise<FireflyLinkDisplay | null> {
    const url = new URL('/v3/farcaster-hub/cast', FIREFLY_ROOT_URL);
    url.searchParams.set('hash', hash);
    const data = fireflyData(await getJson(url, signal));
    if (!data) return null;
    const author = isPlainObject(data.author) ? data.author : {};
    const name = str(author.display_name) ?? str(author.username);
    if (!name) return null;
    return { primary: name, secondary: excerpt(data.text), image: httpsUrl(author.pfp) };
}

async function fetchBskyPost(id: string, signal?: AbortSignal): Promise<FireflyLinkDisplay | null> {
    const uri = bskyAtUri(id, 'app.bsky.feed.post');
    if (!uri) return null;
    const url = new URL('/xrpc/app.bsky.feed.getPosts', BSKY_APPVIEW_URL);
    url.searchParams.set('uris', uri);
    const data = await getJson(url, signal);
    const post = isPlainObject(data) && Array.isArray(data.posts) ? data.posts[0] : undefined;
    if (!isPlainObject(post)) return null;
    const author = isPlainObject(post.author) ? post.author : {};
    const record = isPlainObject(post.record) ? post.record : {};
    const name = str(author.displayName) ?? str(author.handle);
    if (!name) return null;
    return { primary: name, secondary: excerpt(record.text), image: httpsUrl(author.avatar) };
}

async function fetchFarcasterChannel(id: string, signal?: AbortSignal): Promise<FireflyLinkDisplay | null> {
    const url = new URL('/v3/farcaster-hub/channel_v2', FIREFLY_ROOT_URL);
    url.searchParams.set('channelHandle', id);
    const data = fireflyData(await getJson(url, signal));
    const channel = data && isPlainObject(data.channel) ? data.channel : null;
    if (!channel) return null;
    return { primary: str(channel.name) ?? `/${id}`, secondary: `/${id}`, image: httpsUrl(channel.image_url) };
}

async function fetchBskyFeed(id: string, signal?: AbortSignal): Promise<FireflyLinkDisplay | null> {
    const uri = bskyAtUri(id, 'app.bsky.feed.generator');
    if (!uri) return null;
    const url = new URL('/xrpc/app.bsky.feed.getFeedGenerator', BSKY_APPVIEW_URL);
    url.searchParams.set('feed', uri);
    const data = await getJson(url, signal);
    const view = isPlainObject(data) && isPlainObject(data.view) ? data.view : null;
    const name = view ? str(view.displayName) : undefined;
    if (!view || !name) return null;
    return { primary: name, image: httpsUrl(view.avatar) };
}

async function fetchWallet(address: string, chain: 'evm' | 'solana', signal?: AbortSignal) {
    const url = new URL('/v2/wallet/profileinfo', FIREFLY_ROOT_URL);
    url.searchParams.set(chain === 'solana' ? 'solanaAddress' : 'walletAddress', address);
    const card = parseWalletProfileInfo(await getJson(url, signal), address, SITE_URL_OFFICIAL);
    if (!card) return null;
    const short = shortAddress(address);
    return {
        primary: card.name,
        secondary: card.name === card.address ? undefined : short,
        image: httpsUrl(card.avatar),
    };
}

/**
 * Fetch the display data for one link target. null means Firefly has nothing to show for it
 * (or the kind needs no fetch); the chip then keeps its identity-derived label.
 */
async function fetchFireflyLinkDisplay(
    target: FireflyLinkTarget,
    signal?: AbortSignal,
): Promise<FireflyLinkDisplay | null> {
    switch (target.kind) {
        case 'profile':
            if (target.source === 'farcaster') return fetchFarcasterProfile(target.handle, signal);
            if (target.source === 'bsky') return fetchBskyProfile(target.handle, signal);
            if (target.source === 'x') return fetchXProfile(target.handle, signal);
            if (target.source === 'lens') return fetchLensProfile(target.handle, signal);
            return null;
        case 'post':
            if (target.source === 'farcaster') return fetchFarcasterPost(target.id, signal);
            if (target.source === 'bsky') return fetchBskyPost(target.id, signal);
            if (target.source === 'x') return fetchXPost(target.id, signal);
            if (target.source === 'lens') return fetchLensPost(target.id, signal);
            return null;
        case 'club':
            if (target.source === 'farcaster') return fetchFarcasterChannel(target.id, signal);
            if (target.source === 'bsky') return fetchBskyFeed(target.id, signal);
            if (target.source === 'lens') return fetchLensGroup(target.id, signal);
            return null;
        case 'wallet':
            return fetchWallet(target.address, target.chain, signal);
        case 'prediction': {
            const data = await fetchPredictionEvent(
                { platform: target.platform, id: target.id, multi: target.multi },
                signal,
            );
            return data ? { primary: data.title, image: httpsUrl(data.image) } : null;
        }
        case 'predictionTrader': {
            const data = await fetchPredictionTrader({ platform: target.platform, address: target.address }, signal);
            if (!data) return null;
            const short = shortAddress(target.address);
            return {
                primary: data.name,
                secondary: data.name === short ? undefined : short,
                image: httpsUrl(data.avatar),
            };
        }
        case 'token': {
            const data = await fetchTokenCard(
                target.market === 'cex'
                    ? { kind: 'cex', coingeckoId: target.coingeckoId }
                    : { kind: 'dex', chainId: target.chainId, address: target.address },
                signal,
            );
            if (!data) return null;
            return {
                primary: `$${data.symbol}`,
                secondary: data.name.toUpperCase() === data.symbol ? undefined : data.name,
                image: httpsUrl(data.logo),
            };
        }
        case 'tx': {
            const data = await fetchTransactionCard({ chainId: target.chainId, hash: target.hash }, signal);
            if (!data) return null;
            return {
                primary: `${data.fromToken.amount} ${data.fromToken.symbol} → ${data.toToken.amount} ${data.toToken.symbol}`,
                secondary: shortAddress(target.hash),
            };
        }
        case 'article': {
            const data = await fetchArticleCard({ id: target.id }, signal);
            return data ? { primary: data.title, image: httpsUrl(data.authorAvatar) ?? httpsUrl(data.cover) } : null;
        }
        case 'perps':
        case 'search':
        case 'predictionCategory':
            return null;
    }
}

/** Needs no request: the identity is already the full label. */
export function isFireflyLinkStatic(target: FireflyLinkTarget): boolean {
    return target.kind === 'perps' || target.kind === 'search' || target.kind === 'predictionCategory';
}

const cache = new Map<string, Promise<FireflyLinkDisplay | null>>();

/**
 * Shared, de-duplicated lookup: every chip for the same entity on the page reuses one request.
 * Failed requests are evicted so a later mount can retry.
 */
export function loadFireflyLinkDisplay(target: FireflyLinkTarget): Promise<FireflyLinkDisplay | null> {
    const key = fireflyLinkKey(target);
    const cached = cache.get(key);
    if (cached) return cached;
    const pending = fetchFireflyLinkDisplay(target).catch((error: unknown) => {
        cache.delete(key);
        throw error;
    });
    cache.set(key, pending);
    return pending;
}
