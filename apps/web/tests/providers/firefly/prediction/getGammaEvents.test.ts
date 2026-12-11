import { Locale } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { fetchJson, fillEventBookmarkStatusForEvents } = vi.hoisted(() => ({
    fetchJson: vi.fn(),
    fillEventBookmarkStatusForEvents: vi.fn(async <T>(events: T) => events),
}));

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson }));
vi.mock('#/services/fillEventBookmarkStatusForEvents.js', () => ({ fillEventBookmarkStatusForEvents }));
vi.mock('#/settings/index.js', () => ({
    settings: {
        FIREFLY_ROOT_URL: 'https://api.firefly.land',
    },
}));

import { getGammaEvents } from '#/providers/firefly/prediction/getGammaEvents.js';

describe('getGammaEvents', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        fetchJson.mockResolvedValue({ data: [] });
    });

    it('serializes repeated tag_id, exclude_tag_id, order, ascending, and end_date_min', async () => {
        await getGammaEvents({
            tag_id: [21, 102892],
            tag_match: 'all',
            order: 'endDate',
            ascending: true,
            end_date_min: '2026-12-11T10:30:00.000Z',
            exclude_tag_id: [833],
            locale: Locale.zhHans,
        });

        expect(fetchJson).toHaveBeenCalledTimes(1);
        const requestedUrl = new URL(fetchJson.mock.calls[0]![0] as string);
        expect(requestedUrl.origin + requestedUrl.pathname).toBe('https://api.firefly.land/v1/polymarket/gamma/events');
        expect(requestedUrl.searchParams.getAll('tag_id')).toEqual(['21', '102892']);
        expect(requestedUrl.searchParams.get('tag_match')).toBe('all');
        expect(requestedUrl.searchParams.get('order')).toBe('endDate');
        expect(requestedUrl.searchParams.get('ascending')).toBe('true');
        expect(requestedUrl.searchParams.get('end_date_min')).toBe('2026-12-11T10:30:00.000Z');
        expect(requestedUrl.searchParams.getAll('exclude_tag_id')).toEqual(['833']);
        expect(requestedUrl.searchParams.get('locale')).toBe(Locale.zhHans);
    });
});
