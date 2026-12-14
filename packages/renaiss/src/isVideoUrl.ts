const VIDEO_EXTENSION = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;

/** Whether a pack media URL points at a video (by extension); everything else renders as an image. */
export function isVideoUrl(url: string | null | undefined): url is string {
    return !!url && VIDEO_EXTENSION.test(url);
}

/** The URL when it is usable as a still image (a poster or fallback), otherwise `undefined`. */
export function getImageUrl(url: string | null | undefined): string | undefined {
    return url && !isVideoUrl(url) ? url : undefined;
}

const ANIMATED_IMAGE_EXTENSION = /\.(webp|gif|apng)(\?|#|$)/i;

/**
 * Whether a pack media URL may be an animated image. Those are served as they are: the image
 * optimizer would re-encode megabytes of frames for nothing (or flatten them).
 */
export function isAnimatedImageUrl(url: string | null | undefined): url is string {
    return !!url && ANIMATED_IMAGE_EXTENSION.test(url);
}
