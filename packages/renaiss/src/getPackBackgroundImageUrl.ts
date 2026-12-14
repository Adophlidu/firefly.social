import { isVideoUrl } from '#/isVideoUrl.js';
import type { CardPack } from '#/types.js';

const BACKGROUND_VIDEO = /^(.*\/)bg\.[a-z0-9]+((?:[?#].*)?)$/i;

/**
 * A still of the pack's machine room background: the banner itself when it is an image, else the
 * `bg.jpg` next to a `bg.<video>` banner. Hashed video names (`bg_v3-xxxx.mp4`) have no known
 * still, so they give `null`.
 */
export function getPackBackgroundImageUrl(pack: Pick<CardPack, 'packBannerVideoUrl'>): string | null {
    const url = pack.packBannerVideoUrl;
    if (!url) return null;
    if (!isVideoUrl(url)) return url;
    const match = BACKGROUND_VIDEO.exec(url);
    return match ? `${match[1]}bg.jpg${match[2]}` : null;
}
