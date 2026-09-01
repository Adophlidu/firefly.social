/**
 * KLIPY's CDN. Embed URIs must keep this host: the official Bluesky app
 * recognises a GIF by it, and rewrites it to its own proxy at render time.
 */
export const KLIPY_CDN_HOSTNAME = 'static.klipy.com';

/** Bluesky's CDN proxy for KLIPY assets. Used for playback and grid thumbnails. */
export const KLIPY_PROXY_HOSTNAME = 'k.gifs.bsky.app';
