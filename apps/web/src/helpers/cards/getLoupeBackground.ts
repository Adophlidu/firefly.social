import type { LoupeRect } from '#/helpers/cards/getContainedImageRect.js';

interface GetLoupeBackgroundOptions {
    /** Viewport coordinates of the cursor. */
    pointer: { x: number; y: number };
    /** The displayed picture (see `getContainedImageRect`), in viewport coordinates. */
    image: LoupeRect;
    zoom: number;
    lensSize: number;
}

/**
 * The CSS background of a magnifier lens: the picture scaled by `zoom`, shifted so the point under
 * the cursor sits at the centre of the lens.
 */
export function getLoupeBackground({ pointer, image, zoom, lensSize }: GetLoupeBackgroundOptions) {
    const x = (pointer.x - image.left) * zoom - lensSize / 2;
    const y = (pointer.y - image.top) * zoom - lensSize / 2;
    return {
        backgroundSize: `${image.width * zoom}px ${image.height * zoom}px`,
        backgroundPosition: `${-x}px ${-y}px`,
    };
}
