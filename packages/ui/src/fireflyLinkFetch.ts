import { FIREFLY_ROOT_URL, SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

import { fetchArticleCard } from '#/articleCardFetch.js';
import { fireflyLinkKey, type FireflyLinkTarget, shortAddress } from '#/fireflyLinkData.js';
import { fetchPredictionEvent } from '#/predictionEventFetch.js';
import { fetchPredictionTrader } from '#/predictionTraderFetch.js';
import { fetchTokenCard } from '#/tokenCardFetch.js';
import { fetchTransactionCard } from '#/transactionCardFetch.js';
import { parseWalletProfileInfo } from '#/walletCardData.js';

const BSKY_APPVIEW_URL = 'https://public.api.bsky.app';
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
            // Lens and X have no anonymous Firefly lookup yet.
            return null;
        case 'post':
            if (target.source === 'farcaster') return fetchFarcasterPost(target.id, signal);
            if (target.source === 'bsky') return fetchBskyPost(target.id, signal);
            return null;
        case 'club':
            if (target.source === 'farcaster') return fetchFarcasterChannel(target.id, signal);
            if (target.source === 'bsky') return fetchBskyFeed(target.id, signal);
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
