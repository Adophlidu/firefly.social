import { PACK_IMAGE_FILE_NAMES, PACK_RENDER_URLS } from '#/constants.js';
import type { CardPack } from '#/types.js';

type PackMedia = Pick<CardPack, 'packBannerVideoUrl' | 'gachaMachineVideoUrl' | 'gachaRippingPackAnimationVideoUrl'>;

const PACK_FOLDER = /^(.*\/packs\/)([^/?#]+)\//;

function getPackMediaFolder(pack: PackMedia) {
    for (const url of [pack.gachaMachineVideoUrl, pack.packBannerVideoUrl, pack.gachaRippingPackAnimationVideoUrl]) {
        const match = url ? PACK_FOLDER.exec(url) : null;
        if (match) return { base: match[1], key: match[2] };
    }
    return null;
}

/** The pack's media folder (`.../packs/<key>/...`), from the machine, banner or rip media, in that order. */
export function getPackMediaKey(pack: PackMedia): string | null {
    return getPackMediaFolder(pack)?.key ?? null;
}

/** The optimised pack render hosted by renaiss.xyz, or `null` when the pack has none listed. */
export function getPackRenderUrl(pack: PackMedia): string | null {
    const key = getPackMediaKey(pack);
    return key && Object.hasOwn(PACK_RENDER_URLS, key) ? PACK_RENDER_URLS[key] : null;
}

/**
 * The pack image URLs to try, best first: the optimised render when one is listed, then the image
 * files in the pack's own media folder. Empty when the pack has no media folder.
 */
export function getPackImageCandidates(pack: PackMedia): string[] {
    const folder = getPackMediaFolder(pack);
    if (!folder) return [];

    const render = getPackRenderUrl(pack);
    const files = PACK_IMAGE_FILE_NAMES.map((name) => `${folder.base}${folder.key}/${encodeURIComponent(name)}`);
    return render ? [render, ...files] : files;
}
