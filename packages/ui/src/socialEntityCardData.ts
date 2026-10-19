/**
 * Parsers for the social entity client tools (`@firefly/social-post`,
 * `@firefly/social-profile`, `@firefly/social-channel`). Unlike the other entity
 * cards these can't self-hydrate — X / Farcaster / Lens / Bluesky need a
 * signed-in SDK — so the payload carries the rendered fields and the card is
 * pure presentation. Everything is re-validated here: payloads come from the
 * model or from a user message, never trust them.
 */

export type SocialEntitySource = 'farcaster' | 'lens' | 'twitter' | 'bsky';

export interface SocialEntityAuthor {
    displayName: string;
    handle: string;
    avatar?: string;
}

export interface SocialPostMedia {
    url: string;
    kind: 'image' | 'video';
}

export interface SocialPostCardData {
    source: SocialEntitySource;
    id: string;
    author: SocialEntityAuthor;
    text?: string;
    media: SocialPostMedia[];
    createdAt?: number;
    stats?: { replies?: number; reposts?: number; likes?: number };
}

export interface SocialProfileCardData {
    source: SocialEntitySource;
    id?: string;
    handle: string;
    displayName: string;
    avatar?: string;
    bio?: string;
    followerCount?: number;
    followingCount?: number;
    verified?: boolean;
}

export interface ChannelCardData {
    source: SocialEntitySource;
    id: string;
    name: string;
    image?: string;
    description?: string;
    followerCount?: number;
}

const SOURCES: readonly SocialEntitySource[] = ['farcaster', 'lens', 'twitter', 'bsky'];
const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/;
const HANDLE = /^[A-Za-z0-9_][A-Za-z0-9._:-]*$/;
const MAX_ID = 200;
const MAX_NAME = 100;
const MAX_TEXT = 4000;
const MAX_BIO = 1000;
const MAX_MEDIA = 4;
const MAX_URL = 2048;

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function toSource(value: unknown): SocialEntitySource | null {
    return SOURCES.includes(value as SocialEntitySource) ? (value as SocialEntitySource) : null;
}

function toId(value: unknown, pattern = ID): string | null {
    return typeof value === 'string' && value.length <= MAX_ID && pattern.test(value) ? value : null;
}

function toText(value: unknown, max: number): string | undefined {
    if (typeof value !== 'string') return undefined;
    const text = value.trim();
    if (!text) return undefined;
    return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

/** https only — the card never loads `http:`, `data:` or `javascript:` sources. */
function toHttpsUrl(value: unknown): string | undefined {
    if (typeof value !== 'string' || value.length > MAX_URL) return undefined;
    try {
        return new URL(value).protocol === 'https:' ? value : undefined;
    } catch {
        return undefined;
    }
}

function toCount(value: unknown): number | undefined {
    return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : undefined;
}

function toAuthor(value: unknown): SocialEntityAuthor | null {
    if (!isPlainObject(value)) return null;
    const displayName = toText(value.displayName, MAX_NAME);
    const handle = toText(value.handle, MAX_NAME)?.replace(/^@/, '');
    if (!displayName || !handle) return null;
    return { displayName, handle, avatar: toHttpsUrl(value.avatar) };
}

function toMedia(value: unknown): SocialPostMedia[] {
    if (!Array.isArray(value)) return [];
    const media: SocialPostMedia[] = [];
    for (const item of value.slice(0, MAX_MEDIA)) {
        if (!isPlainObject(item)) continue;
        const url = toHttpsUrl(item.url);
        if (!url || (item.kind !== 'image' && item.kind !== 'video')) continue;
        media.push({ url, kind: item.kind });
    }
    return media;
}

function toStats(value: unknown): SocialPostCardData['stats'] {
    if (!isPlainObject(value)) return undefined;
    const stats = { replies: toCount(value.replies), reposts: toCount(value.reposts), likes: toCount(value.likes) };
    return Object.values(stats).some((count) => count !== undefined) ? stats : undefined;
}

export function parseSocialPostPayload(payload: Record<string, unknown>): SocialPostCardData | null {
    const source = toSource(payload.source);
    const id = toId(payload.id);
    const author = toAuthor(payload.author);
    if (!source || !id || !author) return null;
    return {
        source,
        id,
        author,
        text: toText(payload.text, MAX_TEXT),
        media: toMedia(payload.media),
        createdAt: toCount(payload.createdAt),
        stats: toStats(payload.stats),
    };
}

export function parseSocialProfilePayload(payload: Record<string, unknown>): SocialProfileCardData | null {
    const source = toSource(payload.source);
    const handle = toId(payload.handle, HANDLE);
    const displayName = toText(payload.displayName, MAX_NAME);
    if (!source || !handle || !displayName) return null;
    return {
        source,
        id: toText(payload.id, MAX_ID),
        handle,
        displayName,
        avatar: toHttpsUrl(payload.avatar),
        bio: toText(payload.bio, MAX_BIO),
        followerCount: toCount(payload.followerCount),
        followingCount: toCount(payload.followingCount),
        verified: payload.verified === true ? true : undefined,
    };
}

export function parseChannelCardPayload(payload: Record<string, unknown>): ChannelCardData | null {
    const source = toSource(payload.source);
    const id = toId(payload.id);
    const name = toText(payload.name, MAX_NAME);
    if (!source || !id || !name) return null;
    return {
        source,
        id,
        name,
        image: toHttpsUrl(payload.image),
        description: toText(payload.description, MAX_BIO),
        followerCount: toCount(payload.followerCount),
    };
}

/** Path segment the web app uses for a source (`twitter` → `x`). */
function sourceInUrl(source: SocialEntitySource): string {
    return source === 'twitter' ? 'x' : source;
}

export function socialPostHref(siteUrl: string, data: Pick<SocialPostCardData, 'source' | 'id'>): string {
    return `${siteUrl}/post/${sourceInUrl(data.source)}/${encodeURIComponent(data.id)}`;
}

export function socialProfileHref(siteUrl: string, data: Pick<SocialProfileCardData, 'source' | 'handle'>): string {
    return `${siteUrl}/profile/${sourceInUrl(data.source)}/${encodeURIComponent(data.handle)}`;
}

export function channelHref(siteUrl: string, data: Pick<ChannelCardData, 'source' | 'id'>): string {
    return `${siteUrl}/club/${sourceInUrl(data.source)}/${encodeURIComponent(data.id)}`;
}
