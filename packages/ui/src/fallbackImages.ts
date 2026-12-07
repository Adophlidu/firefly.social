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

/** Monochrome Firefly mark from packages/assets/firefly-monochrome.svg; fills the 48 glyph grid. */
function fireflyMarkGlyph(ink: string) {
    return (
        `<g transform="scale(3.2)">` +
        `<path fill="${ink}" fill-rule="evenodd" clip-rule="evenodd" d="M4.2793 2.56641H5.0918V3.37891H4.2793V2.56641ZM9.9668 3.37891V4.19141H10.7793L10.7793 5.81641H11.5918V7.44141H12.4043V11.5039H11.5918V12.3164H10.7793L10.7793 13.1289H9.9668V13.9414H5.0918V13.1289H4.2793V12.3164H3.4668V10.6914H2.6543V6.62891H3.4668V3.37891L4.2793 3.37891V4.19115H5.09171V4.19141H5.0918V5.00391L5.90429 5.00391V3.37891H6.71679V2.56641H5.90429V0.941406H6.71679V1.75391H8.3418V2.56641H9.1543V3.37891H9.9668ZM9.9668 3.37891V2.56641H10.7793V3.37891L9.9668 3.37891ZM4.2793 0.941406H3.4668V1.75391H4.2793V0.941406ZM7.52963 6.62979H8.34213V7.44229H7.52963V6.62979ZM5.90463 9.06729V8.25479H9.15463V9.06729H9.96713V12.3173H9.15463V13.1298H5.90463V12.3173H5.09213V9.06729H5.90463ZM6.71713 9.87979H5.90463V11.5048H6.71713V9.87979ZM9.15463 9.87979V11.5048H8.34213V9.87979H9.15463Z"/>` +
        `</g>`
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

// Rectangle: keep the mark small and centred so a failed banner reads as a gap, not a logo.
export const FALLBACK_RECTANGLE_LIGHT = wrapGlyph(
    1280,
    880,
    'translate(552 352) scale(3.666667)',
    'light',
    fireflyMarkGlyph,
);
export const FALLBACK_RECTANGLE_DARK = wrapGlyph(
    1280,
    880,
    'translate(552 352) scale(3.666667)',
    'dark',
    fireflyMarkGlyph,
);

// Square: the 48 glyph grid maps onto the whole canvas — no empty grey ring at 16px.
export const FALLBACK_SQUARE_LIGHT = wrapGlyph(360, 360, 'scale(7.5)', 'light', fireflyMarkGlyph);
export const FALLBACK_SQUARE_DARK = wrapGlyph(360, 360, 'scale(7.5)', 'dark', fireflyMarkGlyph);

export const FALLBACK_MINIAPP_LIGHT = wrapGlyph(1080, 720, 'translate(468 288) scale(3)', 'light', miniAppTilesGlyph);
export const FALLBACK_MINIAPP_DARK = wrapGlyph(1080, 720, 'translate(468 288) scale(3)', 'dark', miniAppTilesGlyph);

export const FALLBACK_AVATAR_LIGHT = buildAvatarFallback('#ececec', '#c4c4c4');
export const FALLBACK_AVATAR_DARK = buildAvatarFallback('#2e2e2e', '#555');

/** The default avatar on a colour derived from `seed` (an address), so missing avatars in a list stay distinct. */
export function buildSeededAvatarFallback(seed: string) {
    const hue = [...seed.toLowerCase()].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) % 360_007, 7) % 360;
    return buildAvatarFallback(`hsl(${hue},50%,62%)`, `hsl(${hue},60%,86%)`);
}
