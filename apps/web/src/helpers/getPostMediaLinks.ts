import { EMPTY_LIST } from '@dimensiondev/constants';
import { SUPPORTED_MULTIPLE_EMBED_SOURCES } from '@dimensiondev/constants/computed';
import { parseUrl } from '@dimensiondev/utils/parseUrl';

import { GALLERY_MEDIA_TYPES } from '#/helpers/getPostPreviewAttachments.js';
import { resolveAllOembedUrls, resolveOembedUrl } from '#/helpers/resolveOembedUrl.js';
import type { Attachment, Post } from '#/providers/types/SocialMedia.js';

export interface PostMediaLinks {
    /** The URLs PostLinks classifies, in the same order, so the classify query is shared. */
    queryUrls: string[];
    /** Video-player links laid out with the post's media instead of as link cards. */
    mediaUrls: string[];
}

const EMPTY_MEDIA_LINKS: PostMediaLinks = { queryUrls: EMPTY_LIST, mediaUrls: EMPTY_LIST };

const VIDEO_HOSTS = ['twitch.tv', 'kick.com', 'tape.xyz', 'oohlala.xyz'];
const YOUTUBE_VIDEO_PATH_RE = /^\/(?:watch|shorts\/|live\/|embed\/)/;

function matchesHost(hostname: string, host: string) {
    return hostname === host || hostname.endsWith(`.${host}`);
}

/** A link the og worker resolves to a video player iframe (not audio players like Spotify). */
export function isVideoPlayerLink(url: string) {
    const parsed = parseUrl(url);
    if (!parsed) return false;
    const hostname = parsed.hostname.toLowerCase();

    if (matchesHost(hostname, 'youtu.be')) return parsed.pathname.length > 1;
    if (matchesHost(hostname, 'youtube.com')) return YOUTUBE_VIDEO_PATH_RE.test(parsed.pathname);
    if (matchesHost(hostname, 'tiktok.com')) return parsed.pathname.includes('/video/');
    return VIDEO_HOSTS.some((host) => matchesHost(hostname, host));
}

/**
 * Picks the video-player links that join the post's media grid/row. Mirrors PostLinks' choice of
 * URLs, and returns nothing unless the media plus those links add up to more than one item.
 */
export function getPostMediaLinks(
    post: Pick<Post, 'metadata' | 'source'>,
    attachments: Attachment[],
    { hasRpPayload = false, hasPoll = false }: { hasRpPayload?: boolean; hasPoll?: boolean } = {},
): PostMediaLinks {
    const allUrls = resolveAllOembedUrls(post);
    let queryUrls: string[];
    if (allUrls.length > 1 && SUPPORTED_MULTIPLE_EMBED_SOURCES.includes(post.source)) {
        queryUrls = allUrls;
    } else {
        if (hasRpPayload || hasPoll) return EMPTY_MEDIA_LINKS;
        const url = resolveOembedUrl(post);
        queryUrls = url ? [url] : [];
    }

    const mediaUrls = queryUrls.filter(isVideoPlayerLink);
    const galleryCount = attachments.filter((x) => GALLERY_MEDIA_TYPES.includes(x.type)).length;
    if (!mediaUrls.length || galleryCount + mediaUrls.length < 2) return EMPTY_MEDIA_LINKS;

    return { queryUrls, mediaUrls };
}
