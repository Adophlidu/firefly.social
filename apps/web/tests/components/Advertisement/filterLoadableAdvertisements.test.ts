import { AdvertisementType } from '@dimensiondev/enums';
import { describe, expect, it, vi } from 'vitest';

import { filterLoadableAdvertisements } from '#/components/Advertisement/filterLoadableAdvertisements.js';
import type { Advertisement } from '#/types/advertisement.js';

function createAd(image: string, sort = 0): Advertisement {
    return { type: AdvertisementType.Link, image, link: '/event', sort };
}

describe('filterLoadableAdvertisements', () => {
    it('keeps only the ads whose image loads, in their original order', async () => {
        const ads = [
            createAd('https://cdn/broken.png', 100),
            createAd('https://cdn/ok.png', 101),
            createAd('/local.webp'),
        ];
        const probe = vi.fn(async (src: string) => !src.includes('broken'));

        await expect(filterLoadableAdvertisements(ads, probe, 1000)).resolves.toEqual([ads[1], ads[2]]);
        expect(probe).toHaveBeenCalledTimes(3);
        expect(probe).toHaveBeenCalledWith('https://cdn/ok.png', 1000);
    });

    it('drops an ad without an image without probing it', async () => {
        const probe = vi.fn(async () => true);

        await expect(filterLoadableAdvertisements([createAd('')], probe)).resolves.toEqual([]);
        expect(probe).not.toHaveBeenCalled();
    });

    it('returns an empty list when every image fails', async () => {
        const ads = [createAd('https://cdn/a.png'), createAd('https://cdn/b.png')];

        await expect(filterLoadableAdvertisements(ads, async () => false)).resolves.toEqual([]);
    });
});
