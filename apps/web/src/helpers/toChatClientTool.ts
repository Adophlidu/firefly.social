import { AttachmentType, type PredictionPlatform, Source } from '@dimensiondev/enums';
import type { ClientToolInvocation } from '@dimensiondev/ui/userClientTools';

import type { Channel, Post, Profile } from '#/providers/types/SocialMedia.js';

const MAX_TEXT = 4000;
const MAX_BIO = 1000;
const MAX_NAME = 100;
const MAX_MEDIA = 4;

const SOURCE_IN_PAYLOAD = {
    [Source.Farcaster]: 'farcaster',
    [Source.Lens]: 'lens',
    [Source.Twitter]: 'twitter',
    [Source.Bsky]: 'bsky',
} as const;

function clip(value: string | undefined, max: number): string | undefined {
    const text = value?.trim();
    if (!text) return undefined;
    return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

function httpsUrl(value: string | undefined): string | undefined {
    return value?.startsWith('https://') ? value : undefined;
}

function count(value: number | undefined): number | undefined {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : undefined;
}

/** Drop `undefined` so the payload only carries keys the schema knows about. */
function compactPayload<T extends Record<string, unknown>>(payload: T): Record<string, unknown> {
    return Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== undefined));
}

/**
 * Whether a post may be handed to the chat agent: the viewer must be able to
 * see all of it, so nothing restricted (protected X, encrypted or hidden posts)
 * ever reaches the model. `post.restrictions` is not checked: it holds reply
 * settings (who may reply), which X and Bluesky set on public posts.
 */
export function canAskChatAboutPost(post: Post): boolean {
    return !post.isEncrypted && !post.isHidden && !post.author.protected;
}

export function canAskChatAboutProfile(profile: Profile): boolean {
    return !profile.protected;
}

export function postToChatClientTool(post: Post): ClientToolInvocation {
    const id = post.source === Source.Lens && post.slug ? post.slug : post.postId;
    const content = post.metadata.content;
    const media = (content?.attachments ?? [])
        .filter((attachment) => attachment.type === AttachmentType.Image || attachment.type === AttachmentType.Video)
        .map((attachment) => ({
            url: httpsUrl(attachment.uri),
            kind: attachment.type === AttachmentType.Video ? ('video' as const) : ('image' as const),
        }))
        .filter((attachment): attachment is { url: string; kind: 'image' | 'video' } => !!attachment.url)
        .slice(0, MAX_MEDIA);
    const stats = post.stats
        ? compactPayload({
              replies: count(post.stats.comments),
              reposts: count(post.stats.mirrors),
              likes: count(post.stats.reactions),
          })
        : undefined;

    return {
        name: '@firefly/social-post',
        payload: compactPayload({
            source: SOURCE_IN_PAYLOAD[post.source],
            id,
            author: compactPayload({
                displayName: clip(post.author.displayName, MAX_NAME) || post.author.handle || post.author.profileId,
                handle: post.author.handle || post.author.profileId,
                avatar: httpsUrl(post.author.pfp),
            }),
            text: clip(content?.content ?? post.metadata.article?.title, MAX_TEXT),
            media: media.length ? media : undefined,
            createdAt: count(post.timestamp),
            stats: stats && Object.keys(stats).length ? stats : undefined,
        }),
    };
}

export function profileToChatClientTool(profile: Profile): ClientToolInvocation {
    return {
        name: '@firefly/social-profile',
        payload: compactPayload({
            source: SOURCE_IN_PAYLOAD[profile.source],
            id: profile.profileId || undefined,
            handle: profile.handle || profile.profileId,
            displayName: clip(profile.displayName, MAX_NAME) || profile.handle || profile.profileId,
            avatar: httpsUrl(profile.pfp),
            bio: clip(profile.bio, MAX_BIO),
            followerCount: count(profile.followerCount),
            followingCount: count(profile.followingCount),
            verified: profile.verified || undefined,
        }),
    };
}

export function channelToChatClientTool(channel: Channel): ClientToolInvocation {
    return {
        name: '@firefly/social-channel',
        payload: compactPayload({
            source: SOURCE_IN_PAYLOAD[channel.source],
            id: channel.id,
            name: clip(channel.name, MAX_NAME) || channel.id,
            image: httpsUrl(channel.imageUrl),
            description: clip(channel.description, MAX_BIO),
            followerCount: count(channel.followerCount),
        }),
    };
}

export interface ChatTokenTarget {
    /** CEX route: CoinGecko coin id. */
    coingeckoId?: string;
    /** DEX route: chain id + contract (or Solana mint) address. */
    chainId?: number;
    address?: string;
    symbol?: string;
}

/** Identity only: the token card fetches its own market data. */
export function tokenToChatClientTool({
    coingeckoId,
    chainId,
    address,
    symbol,
}: ChatTokenTarget): ClientToolInvocation {
    const displaySymbol = symbol && /^[A-Za-z0-9.$-]{1,24}$/.test(symbol) ? symbol.toUpperCase() : undefined;
    return {
        name: '@firefly/token-card',
        payload: compactPayload(
            coingeckoId
                ? { coingecko_id: coingeckoId, symbol: displaySymbol }
                : { chain_id: chainId, address, symbol: displaySymbol },
        ),
    };
}

/** Identity only: the wallet card resolves the name, avatar and net worth itself. */
export function walletToChatClientTool(address: string): ClientToolInvocation {
    return { name: '@firefly/wallet-card', payload: { address } };
}

/** Identity only: the event card fetches the title, odds and volume itself. */
export function predictionEventToChatClientTool(
    platform: PredictionPlatform,
    id: string,
    multi: boolean,
): ClientToolInvocation {
    return { name: '@firefly/prediction-event', payload: compactPayload({ platform, id, multi: multi || undefined }) };
}

/** Identity only: the trader card fetches the name, PnL and volume itself. */
export function predictionTraderToChatClientTool(platform: PredictionPlatform, address: string): ClientToolInvocation {
    return { name: '@firefly/prediction-trader', payload: { platform, address } };
}

/** Identity only: the article card fetches the title, excerpt and author itself. */
export function articleToChatClientTool(id: string): ClientToolInvocation {
    return { name: '@firefly/article-card', payload: { id } };
}

/** Identity only: the perps card fetches price, funding and open interest from Hyperliquid. */
export function perpsToChatClientTool(coin: string): ClientToolInvocation {
    return { name: '@firefly/perps-card', payload: { coin } };
}
