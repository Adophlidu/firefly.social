interface ClampPanOptions {
    /** The `translate()` applied before `scale()`, with the transform origin at the stage centre. */
    translate: { x: number; y: number };
    scale: number;
    stage: { width: number; height: number };
}

/**
 * Limits the pan of a zoomed image so its edges can go no further than the centre of the stage.
 * At 1x (or below) the image is not pannable.
 */
export function clampPan({ translate, scale, stage }: ClampPanOptions) {
    if (scale <= 1) return { x: 0, y: 0 };
    const maxX = (stage.width * scale) / 2;
    const maxY = (stage.height * scale) / 2;
    // `+ 0` turns -0 into 0.
    return {
        x: Math.max(-maxX, Math.min(translate.x, maxX)) + 0,
        y: Math.max(-maxY, Math.min(translate.y, maxY)) + 0,
    };
}
