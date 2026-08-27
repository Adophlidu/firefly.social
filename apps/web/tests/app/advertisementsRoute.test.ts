import { beforeEach, describe, expect, test, vi } from 'vitest';

const { getAdvertisements } = vi.hoisted(() => ({ getAdvertisements: vi.fn() }));

vi.mock('#/components/Advertisement/getAdvertisements.js', () => ({ getAdvertisements }));

import { GET } from '#/app/api/advertisements/route.js';

describe('GET /api/advertisements', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    test('returns the shared public advertisements with CDN caching', async () => {
        const advertisements = [{ image: 'https://example.com/ad.png', link: 'https://example.com', sort: 0 }];
        getAdvertisements.mockResolvedValue(advertisements);

        const response = await GET();

        await expect(response.json()).resolves.toEqual(advertisements);
        expect(response.headers.get('cache-control')).toBe('public, s-maxage=3600, stale-while-revalidate=60');
    });
});
