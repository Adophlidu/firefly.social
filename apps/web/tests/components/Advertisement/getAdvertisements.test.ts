import { ActivityStatus } from '@dimensiondev/enums';
import { describe, expect, it, vi } from 'vitest';

import { FALLBACK_ADVERTISEMENT } from '#/components/Advertisement/fallbackAdvertisement.js';
import { getAdvertisements } from '#/components/Advertisement/getAdvertisements.js';

const { getFireflyActivityList } = vi.hoisted(() => ({ getFireflyActivityList: vi.fn() }));

vi.mock('#/providers/firefly/activity/getFireflyActivityList.js', () => ({ getFireflyActivityList }));

describe('getAdvertisements', () => {
    it('links a campaign banner to its event page', async () => {
        getFireflyActivityList.mockResolvedValue({
            data: [
                {
                    name: 'firefly-is-back',
                    iframe: '/campaigns-iframe/firefly-is-back',
                    status: ActivityStatus.Active,
                    web_banner_url: 'https://media.firefly.land/notice.png',
                },
            ],
        });

        const ads = await getAdvertisements();

        expect(ads.map((ad) => ad.image)).toEqual([
            'https://media.firefly.land/notice.png',
            FALLBACK_ADVERTISEMENT.image,
        ]);
        expect(ads[0].link).toBe('/event/firefly-is-back');
    });

    it('falls back to the static ad when the activity list fails', async () => {
        getFireflyActivityList.mockRejectedValue(new Error('down'));

        expect(await getAdvertisements()).toEqual([FALLBACK_ADVERTISEMENT]);
    });
});
