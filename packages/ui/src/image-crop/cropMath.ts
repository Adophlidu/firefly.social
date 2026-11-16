export type CropPreset = 'original' | 'wide' | 'square';

/** Resolution-independent crop: the frame preset, a zoom factor and the crop centre in normalized image coords. */
export interface ImageCropState {
    preset: CropPreset;
    zoom: number;
    centerX: number;
    centerY: number;
}

export interface CropRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export const MIN_CROP_ZOOM = 1;
export const MAX_CROP_ZOOM = 3;

export const DEFAULT_CROP_STATE: ImageCropState = { preset: 'original', zoom: 1, centerX: 0.5, centerY: 0.5 };

export function resolveCropAspect(preset: CropPreset, imageWidth: number, imageHeight: number) {
    switch (preset) {
        case 'wide':
            return 16 / 9;
        case 'square':
            return 1;
        default:
            return imageWidth / imageHeight;
    }
}

function clamp(value: number, min: number, max: number) {
    return Math.min(max, Math.max(min, value));
}

/** Crop size in image pixels: the largest rect of the preset's aspect inside the image, shrunk by zoom. */
export function getCropSize(state: Pick<ImageCropState, 'preset' | 'zoom'>, imageWidth: number, imageHeight: number) {
    const aspect = resolveCropAspect(state.preset, imageWidth, imageHeight);
    const zoom = clamp(state.zoom, MIN_CROP_ZOOM, MAX_CROP_ZOOM);
    const coverWidth = aspect > imageWidth / imageHeight ? imageWidth : imageHeight * aspect;
    return { width: coverWidth / zoom, height: coverWidth / aspect / zoom };
}

/** Clamps zoom and centre so the crop never leaves the image. */
export function clampCropState(state: ImageCropState, imageWidth: number, imageHeight: number): ImageCropState {
    const zoom = clamp(state.zoom, MIN_CROP_ZOOM, MAX_CROP_ZOOM);
    const { width, height } = getCropSize({ preset: state.preset, zoom }, imageWidth, imageHeight);
    const halfX = width / imageWidth / 2;
    const halfY = height / imageHeight / 2;
    return {
        preset: state.preset,
        zoom,
        centerX: clamp(state.centerX, halfX, 1 - halfX),
        centerY: clamp(state.centerY, halfY, 1 - halfY),
    };
}

/** The source rectangle, in image pixels, to draw onto the output canvas. */
export function getCropRect(state: ImageCropState, imageWidth: number, imageHeight: number): CropRect {
    const clamped = clampCropState(state, imageWidth, imageHeight);
    const { width, height } = getCropSize(clamped, imageWidth, imageHeight);
    return {
        x: clamped.centerX * imageWidth - width / 2,
        y: clamped.centerY * imageHeight - height / 2,
        width,
        height,
    };
}

/** True when the crop keeps the whole image, so there is nothing to re-encode. */
export function isIdentityCrop(state: ImageCropState) {
    return state.preset === 'original' && state.zoom <= MIN_CROP_ZOOM;
}
