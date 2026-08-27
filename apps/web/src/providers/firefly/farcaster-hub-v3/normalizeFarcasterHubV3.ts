import { first } from 'lodash-es';

import type { Cast, Channel, ChannelBrief, FarcasterSuggestedFollowUser, User } from '#/providers/types/Firefly.js';

interface EmbedUrl {
    url: string;
}

export interface CastV3 extends Omit<
    Cast,
    | 'fid'
    | 'embeds'
    | 'embed_urls'
    | 'replyCount'
    | 'parentCast'
    | 'quotedCast'
    | 'rootParentCast'
    | 'threads'
    | 'mentions_user'
> {
    fid: string | number;
    embeds?: Array<{ url?: string }>;
    embed_urls?: EmbedUrl[];
    embedded_urls?: Array<string | EmbedUrl>;
    embedded_casts?: CastV3[];
    embeddedCasts?: CastV3[];
    replyCount?: string | number;
    mentions_user?: Array<{ fid: string | number; handle: string }>;
    parentCast?: CastV3;
    quotedCast?: CastV3;
    rootParentCast?: CastV3;
    threads?: CastV3[];
}

export interface UsersPageV3 {
    items?: User[];
    nextCursor?: string | null;
    list?: User[];
    next_cursor?: string | null;
    total?: number;
}

export interface CommentsPageV3 {
    casts?: CastV3[];
    comments?: CastV3[];
    cursor?: string;
    haveLowPriorityComments?: boolean;
}

export interface ChannelsPageV3 {
    channels?: Channel[];
    cursor?: string;
}

function toUrl(value: string | EmbedUrl | { url?: string } | undefined): string | undefined {
    if (!value) return;
    if (typeof value === 'string') return value || undefined;
    return value.url || undefined;
}

function collectEmbedUrls(cast: CastV3): string[] {
    const fromEmbedded = (cast.embedded_urls ?? []).map(toUrl).filter((url): url is string => !!url);
    if (fromEmbedded.length) return fromEmbedded;

    const fromEmbedUrls = (cast.embed_urls ?? []).map((item) => item.url).filter((url): url is string => !!url);
    if (fromEmbedUrls.length) return fromEmbedUrls;

    return (cast.embeds ?? []).map(toUrl).filter((url): url is string => !!url);
}

export function normalizeUser(user: Omit<User, 'fid'> & { fid: string | number }): User {
    return {
        ...user,
        fid: String(user.fid),
        solanaAddresses: user.solanaAddresses ?? [],
        following: user.following ?? 0,
        followers: user.followers ?? 0,
    };
}

export function normalizeChannel<T extends { parent_url?: string; url?: string }>(channel: T): T {
    return {
        ...channel,
        parent_url: channel.parent_url || channel.url || '',
    };
}

export function normalizeCast(cast: CastV3): Cast {
    const embedUrls = collectEmbedUrls(cast);
    const quotedCastSource = cast.quotedCast ?? first(cast.embedded_casts ?? cast.embeddedCasts);

    return {
        ...cast,
        fid: String(cast.fid),
        embeds: embedUrls.map((url) => ({ url })),
        embed_urls: embedUrls.map((url) => ({ url })),
        mentions: cast.mentions ?? [],
        mentions_positions: cast.mentions_positions ?? [],
        mentions_user: (cast.mentions_user ?? []).map((user) => ({
            ...user,
            fid: String(user.fid),
        })),
        likeCount: cast.likeCount ?? 0,
        recastCount: cast.recastCount ?? 0,
        quotedCount: cast.quotedCount ?? 0,
        replyCount: String(cast.replyCount ?? 0),
        parentCast: cast.parentCast ? normalizeCast(cast.parentCast) : undefined,
        quotedCast: quotedCastSource ? normalizeCast(quotedCastSource) : undefined,
        rootParentCast: cast.rootParentCast ? normalizeCast(cast.rootParentCast) : undefined,
        threads: cast.threads?.map(normalizeCast),
        channel: cast.channel ? normalizeChannel(cast.channel) : undefined,
        author: cast.author ? normalizeUser(cast.author) : undefined,
        recastedBy: cast.recastedBy ? normalizeUser(cast.recastedBy) : undefined,
    };
}

export function normalizeCasts(casts: CastV3[] | undefined): Cast[] {
    return (casts ?? []).map(normalizeCast);
}

export function normalizeUsersPage(data: UsersPageV3 | null | undefined): {
    list: User[] | undefined;
    next_cursor: string | undefined;
} {
    if (!data) return { list: undefined, next_cursor: undefined };

    const list = (data.items ?? data.list)?.map(normalizeUser);
    const nextCursor = data.nextCursor ?? data.next_cursor;

    return {
        list,
        next_cursor: nextCursor || undefined,
    };
}

export function normalizeCommentsPage(data: CommentsPageV3): { comments: Cast[]; cursor: string | undefined } {
    return {
        comments: normalizeCasts(data.casts ?? data.comments),
        cursor: data.cursor || undefined,
    };
}

export function normalizeDiscoverChannels(data: ChannelsPageV3 | Array<{ channel: Channel }>): Channel[] {
    if (Array.isArray(data)) {
        return data.map((item) => normalizeChannel(item.channel));
    }
    return (data.channels ?? []).map(normalizeChannel);
}

export function normalizeChannelsPage(data: ChannelsPageV3 | Channel[]): {
    channels: Channel[];
    cursor: string | undefined;
} {
    if (Array.isArray(data)) {
        return { channels: data.map(normalizeChannel), cursor: undefined };
    }
    return {
        channels: (data.channels ?? []).map(normalizeChannel),
        cursor: data.cursor || undefined,
    };
}

export function normalizeChannelBrief(channel: ChannelBrief): ChannelBrief {
    return normalizeChannel(channel);
}

export function normalizeSuggestedFollowList(
    data: FarcasterSuggestedFollowUser[] | { suggestedFollowList?: FarcasterSuggestedFollowUser[]; cursor?: number },
): { suggestedFollowList: FarcasterSuggestedFollowUser[]; cursor: number | undefined } {
    if (Array.isArray(data)) {
        return { suggestedFollowList: data, cursor: undefined };
    }
    return {
        suggestedFollowList: data.suggestedFollowList ?? [],
        cursor: data.cursor,
    };
}
