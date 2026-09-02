import type { MediaSource } from '@dimensiondev/enums';

/**
 * KLIPY names every format with a different file slug, unlike Tenor which
 * encodes the format in the url id, so the slugs have to travel into the
 * Bluesky embed uri for the render side to rebuild playable video urls.
 */
export interface KlipyPlayerSlugs {
    mp4?: string;
    webm?: string;
}

export interface PickedGifImage {
    url: string;
    width: number;
    height: number;
    /** Byte count as a string, the way GIPHY reports it; used for the composer's size limit. */
    size?: string;
}

/**
 * A GIF chosen in the composer, normalized across providers.
 *
 * The field paths mirror the GIPHY `IGif` subset this app actually reads, because
 * picks are persisted verbatim in localStorage (`firefly-recent-gifs`) — recents
 * stored by earlier versions are a superset of this shape and stay readable.
 */
export interface PickedGif {
    id: string;
    title: string;
    source: MediaSource;
    images: {
        /** The GIF itself, as posted. */
        original: PickedGifImage;
        /** Still frame, uploaded as the Bluesky external embed thumb. Only providers in GIF_SOURCES_WITH_STILL_THUMB have one. */
        preview?: PickedGifImage;
        /** Grid thumbnail shown inside the picker. */
        preview_gif: PickedGifImage;
    };
    /** KLIPY only. */
    slugs?: KlipyPlayerSlugs;
}
