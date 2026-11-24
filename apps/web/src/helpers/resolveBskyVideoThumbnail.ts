const BSKY_WATCH_THUMBNAIL = /^https:\/\/video\.bsky\.app\/watch\/([^/]+)\/([^/]+)\/thumbnail\.jpg$/;

/**
 * `video.bsky.app/watch/.../thumbnail.jpg` always 302s (with `no-cache`) to the CDN copy,
 * so point at the CDN directly and skip the redirect on every poster load.
 */
export function resolveBskyVideoThumbnail(url: string | undefined) {
    if (!url) return url;
    const match = url.match(BSKY_WATCH_THUMBNAIL);
    if (!match) return url;
    try {
        const did = decodeURIComponent(match[1]);
        return `https://video.cdn.bsky.app/hls/${did}/${match[2]}/thumbnail.jpg`;
    } catch {
        return url;
    }
}
