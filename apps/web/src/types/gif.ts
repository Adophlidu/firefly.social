import type { IGif } from '#/types/giphy.js';

/**
 * KLIPY names every format with a different file slug, unlike Tenor which
 * encodes the format in the url id, so the slugs have to travel into the
 * Bluesky embed uri for the render side to rebuild playable video urls.
 */
export interface KlipyPlayerSlugs {
    mp4?: string;
    webm?: string;
}

/**
 * A GIF chosen in the composer. Every provider is normalized to Giphy's `IGif`
 * shape; `slugs` is only present for KLIPY.
 */
export type PickedGif = IGif & { slugs?: KlipyPlayerSlugs };
