const CARD_RENDER = /^(.*\/graded-cards-renders\/[^/?#]+\/)nft_image(_[^/?#.]+)?\.(jpe?g|png|webp)(?:[?#].*)?$/i;

/**
 * The transparent cut-out of a graded card render (the slab without the stand and the black
 * background): `.../graded-cards-renders/<cert>/nft_image[_<frame>].jpg` becomes
 * `.../nft_image_standalone[_<frame>].png`. A URL that already is a cut-out is returned as is;
 * back images and anything else give `null`. The cut-out may be missing, so callers fall back to
 * the original render when it fails to load.
 */
export function getStandaloneCardImageUrl(url: string | null | undefined): string | null {
    if (!url) return null;
    const match = CARD_RENDER.exec(url);
    if (!match) return null;
    const [, folder, suffix = ''] = match;
    if (/^_standalone(_|$)/i.test(suffix)) return url;
    if (/^_back(_|$)/i.test(suffix)) return null;
    return `${folder}nft_image_standalone${suffix}.png`;
}
