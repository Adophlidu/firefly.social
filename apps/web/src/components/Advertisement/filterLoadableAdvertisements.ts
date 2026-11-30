import type { Advertisement } from '#/types/advertisement.js';

// A banner that has not loaded by then is dropped rather than holding the whole slot.
export const AD_IMAGE_PROBE_TIMEOUT = 3_000;

export type ImageProbe = (src: string, timeout: number) => Promise<boolean>;

export const probeImage: ImageProbe = (src, timeout) =>
    new Promise((resolve) => {
        const image = new window.Image();
        const timer = window.setTimeout(() => settle(false), timeout);

        function settle(loaded: boolean) {
            window.clearTimeout(timer);
            image.onload = null;
            image.onerror = null;
            resolve(loaded);
        }

        image.onload = () => settle(true);
        image.onerror = () => settle(false);
        image.src = src;
    });

/**
 * Keeps the ads whose image loads. Checking before the carousel renders avoids a blank
 * slide that disappears a moment later; the rendered <img> then hits the browser cache.
 */
export async function filterLoadableAdvertisements(
    ads: Advertisement[],
    probe: ImageProbe = probeImage,
    timeout = AD_IMAGE_PROBE_TIMEOUT,
): Promise<Advertisement[]> {
    const loaded = await Promise.all(ads.map((ad) => (ad.image ? probe(ad.image, timeout) : Promise.resolve(false))));
    return ads.filter((_, index) => loaded[index]);
}
