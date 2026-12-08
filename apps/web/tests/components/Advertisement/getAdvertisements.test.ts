import { ActivityStatus } from '@dimensiondev/enums';
import { describe, expect, it, vi } from 'vitest';

import { FALLBACK_ADVERTISEMENT } from '#/components/Advertisement/fallbackAdvertisement.js';
import { getAdvertisements } from '#/components/Advertisement/getAdvertisements.js';

const { getFireflyActivityList } = vi.hoisted(() => ({ getFireflyActivityList: vi.fn() }));

vi.mock('#/providers/firefly/activity/getFireflyActivityList.js', () => ({ getFireflyActivityList }));

describe('getAdvertisements', () => {
    it('lists the compensation notice before the activity banners', async () => {
        getFireflyActivityList.mockResolvedValue({
            data: [
                { name: 'cs2', status: ActivityStatus.Active, web_banner_url: 'https://media.firefly.land/cs2.png' },
            ],
        });

        const ads = await getAdvertisements();

        expect(ads.map((ad) => ad.image)).toEqual([
            '/image/advertisement/firefly-is-back.webp',
            'https://media.firefly.land/cs2.png',
            FALLBACK_ADVERTISEMENT.image,
        ]);
        expect(ads[0].link).toBe('/firefly-is-back');
    });

    it('still lists the notice when the activity list fails', async () => {
        getFireflyActivityList.mockRejectedValue(new Error('down'));

        expect((await getAdvertisements())[0].link).toBe('/firefly-is-back');
    });
});
