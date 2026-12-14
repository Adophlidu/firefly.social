export interface LoupeRect {
    left: number;
    top: number;
    width: number;
    height: number;
}

interface GetContainedImageRectOptions {
    /** The box the image is laid out in with `object-fit: contain`. */
    box: LoupeRect;
    naturalWidth: number;
    naturalHeight: number;
}

/**
 * The rect of the picture itself inside an `object-contain` box, without the letterbox bars. The
 * whole box is returned while the natural size is unknown (the image has not decoded yet).
 */
export function getContainedImageRect({ box, naturalWidth, naturalHeight }: GetContainedImageRectOptions): LoupeRect {
    if (naturalWidth <= 0 || naturalHeight <= 0 || box.width <= 0 || box.height <= 0) return { ...box };

    const scale = Math.min(box.width / naturalWidth, box.height / naturalHeight);
    const width = naturalWidth * scale;
    const height = naturalHeight * scale;
    return {
        left: box.left + (box.width - width) / 2,
        top: box.top + (box.height - height) / 2,
        width,
        height,
    };
}
