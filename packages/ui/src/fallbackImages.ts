const PICTURE_PALETTE = {
    light: { ground: '#f2f2f2', ink: '#b1b1b1' },
    dark: { ground: '#262626', ink: '#fff', opacity: 0.44 },
} as const;

type Theme = keyof typeof PICTURE_PALETTE;

function toSvgDataUri(svg: string) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function wrapGlyph(width: number, height: number, transform: string, theme: Theme, glyph: (ink: string) => string) {
    const palette = PICTURE_PALETTE[theme];
    const opacityAttr = 'opacity' in palette ? ` opacity="${palette.opacity}"` : '';

    return toSvgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" fill="none" viewBox="0 0 ${width} ${height}">` +
            `<rect width="${width}" height="${height}" fill="${palette.ground}"/>` +
            `<g${opacityAttr} transform="${transform}">${glyph(palette.ink)}</g>` +
            `</svg>`,
    );
}

function pictureFrameGlyph(ink: string) {
    return (
        `<rect x="4" y="8" width="40" height="32" rx="6" fill="${ink}" fill-opacity="0.12" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<circle cx="32" cy="18" r="3.5" fill="${ink}" fill-opacity="0.35"/>` +
        `<path d="M4 33l11.3-10.3a2 2 0 0 1 2.7 0L27 31l4-3.7a2 2 0 0 1 2.7 0L44 33" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
    );
}

function miniAppTilesGlyph(ink: string) {
    return (
        `<rect x="4" y="4" width="18" height="18" rx="6" fill="${ink}" fill-opacity="0.35" stroke="${ink}" stroke-width="2"/>` +
        `<rect x="26" y="4" width="18" height="18" rx="6" fill="${ink}" fill-opacity="0.12" stroke="${ink}" stroke-width="2"/>` +
        `<rect x="4" y="26" width="18" height="18" rx="6" fill="${ink}" fill-opacity="0.12" stroke="${ink}" stroke-width="2"/>` +
        `<circle cx="35" cy="35" r="9" stroke="${ink}" stroke-opacity="0.5" stroke-width="2" stroke-linecap="round" stroke-dasharray="4 4"/>`
    );
}

function buildAvatarFallback(ground: string, ink: string) {
    return toSvgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" fill="none" viewBox="0 0 256 256">` +
            `<rect width="256" height="256" fill="${ground}"/>` +
            `<circle cx="128" cy="104" r="42" fill="${ink}"/>` +
            `<path d="M44 252c0-46.4 37.6-84 84-84s84 37.6 84 84v8H44z" fill="${ink}"/>` +
            `</svg>`,
    );
}

export const FALLBACK_RECTANGLE_LIGHT = wrapGlyph(
    1280,
    880,
    'translate(552 352) scale(3.666667)',
    'light',
    pictureFrameGlyph,
);
export const FALLBACK_RECTANGLE_DARK = wrapGlyph(
    1280,
    880,
    'translate(552 352) scale(3.666667)',
    'dark',
    pictureFrameGlyph,
);

export const FALLBACK_SQUARE_LIGHT = wrapGlyph(360, 360, 'translate(108 108) scale(3)', 'light', pictureFrameGlyph);
export const FALLBACK_SQUARE_DARK = wrapGlyph(360, 360, 'translate(108 108) scale(3)', 'dark', pictureFrameGlyph);

export const FALLBACK_MINIAPP_LIGHT = wrapGlyph(1080, 720, 'translate(468 288) scale(3)', 'light', miniAppTilesGlyph);
export const FALLBACK_MINIAPP_DARK = wrapGlyph(1080, 720, 'translate(468 288) scale(3)', 'dark', miniAppTilesGlyph);

export const FALLBACK_AVATAR_LIGHT = buildAvatarFallback('#ececec', '#c4c4c4');
export const FALLBACK_AVATAR_DARK = buildAvatarFallback('#2e2e2e', '#555');
