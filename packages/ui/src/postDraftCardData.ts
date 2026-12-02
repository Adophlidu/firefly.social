/**
 * Parser for `@firefly/post-draft`: an unsent post the model wrote. The text is
 * what the user would publish, so it is never truncated or rewritten; a payload
 * that does not match the schema renders nothing.
 */

import type { SocialEntitySource } from '#/socialEntityCardData.js';

export type PostDraftPlatform = SocialEntitySource;

export interface PostDraftCardData {
    text: string;
    platform?: PostDraftPlatform;
    title?: string;
}

export const POST_DRAFT_MAX_TEXT = 5000;

const MAX_TITLE = 60;

const PLATFORMS: readonly PostDraftPlatform[] = ['farcaster', 'lens', 'twitter', 'bsky'];
const KEYS = new Set(['schemaVersion', 'text', 'platform', 'title']);

/**
 * Per-post limits of a free account, as in apps/web `MAX_CHAR_SIZE_PER_POST`. Bluesky uses its
 * native 300: past it the Firefly composer turns the post into an article.
 */
export const POST_DRAFT_CHAR_LIMITS: Readonly<Record<PostDraftPlatform, number>> = {
    farcaster: 1024,
    lens: 5000,
    twitter: 280,
    bsky: 300,
};

function isPostDraftPlatform(value: unknown): value is PostDraftPlatform {
    return typeof value === 'string' && (PLATFORMS as readonly string[]).includes(value);
}

/** X weighs most CJK and emoji as two (twitter-text ranges); URLs are not shortened here. */
function isTwitterSingleWeight(codePoint: number) {
    return (
        codePoint <= 4351 ||
        (codePoint >= 8192 && codePoint <= 8205) ||
        (codePoint >= 8208 && codePoint <= 8223) ||
        (codePoint >= 8242 && codePoint <= 8247)
    );
}

/** Length the way the Firefly composer counts it for each network (apps/web `resolveLengthCalculator`). */
export function measurePostDraftLength(text: string, platform?: PostDraftPlatform): number {
    switch (platform) {
        case 'farcaster':
            return new TextEncoder().encode(text).length;
        case 'lens':
            return Array.from(text).reduce((sum, char) => sum + (char.charCodeAt(0) > 128 ? 2 : 1), 0);
        case 'twitter':
            return Array.from(text).reduce(
                (sum, char) => sum + (isTwitterSingleWeight(char.codePointAt(0) ?? 0) ? 1 : 2),
                0,
            );
        case 'bsky':
            return text.length;
        default:
            return Array.from(text).length;
    }
}

export interface PostDraftCount {
    length: number;
    /** Only when the draft names a platform. */
    limit?: number;
    over: boolean;
}

export function countPostDraft(text: string, platform?: PostDraftPlatform): PostDraftCount {
    const length = measurePostDraftLength(text, platform);
    const limit = platform ? POST_DRAFT_CHAR_LIMITS[platform] : undefined;
    return { length, limit, over: limit !== undefined && length > limit };
}

export function parsePostDraftCardPayload(payload: Record<string, unknown>): PostDraftCardData | null {
    if (Object.keys(payload).some((key) => !KEYS.has(key))) return null;
    if (payload.schemaVersion !== undefined && payload.schemaVersion !== 1) return null;

    if (typeof payload.text !== 'string') return null;
    // Edges only: the model often wraps the body in blank lines. Inner line breaks are the post's.
    const text = payload.text.trim();
    if (!text || text.length > POST_DRAFT_MAX_TEXT) return null;

    const { platform, title } = payload;
    if (platform !== undefined && !isPostDraftPlatform(platform)) return null;
    if (title !== undefined && typeof title !== 'string') return null;

    // The label is cosmetic: clip it rather than drop the draft.
    const label = typeof title === 'string' ? title.trim() : '';
    return {
        text,
        platform: isPostDraftPlatform(platform) ? platform : undefined,
        title: label ? (label.length > MAX_TITLE ? `${label.slice(0, MAX_TITLE).trimEnd()}…` : label) : undefined,
    };
}
