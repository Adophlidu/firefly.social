import { beforeEach, describe, expect, it, vi } from 'vitest';

const fetchMock = vi.hoisted(() => vi.fn());

vi.mock('#/providers/twitter/SessionHolder.js', () => ({
    twitterSessionHolder: { fetch: fetchMock },
}));

import { getProfilesByHandlesFromOfficial } from '#/providers/twitter/getProfilesByHandlesFromOfficial.js';

describe('getProfilesByHandlesFromOfficial', () => {
    beforeEach(() => {
        fetchMock.mockReset();
    });

    it('looks up the valid handles in one batch and skips the ones X would reject', async () => {
        fetchMock.mockResolvedValue({
            success: true,
            data: [
                {
                    id: '42',
                    username: 'ryanfang95',
                    name: 'Ryan Fang',
                    profile_image_url: 'https://example.com/a_normal.jpg',
                },
            ],
        });

        const profiles = await getProfilesByHandlesFromOfficial([
            'ryanfang95',
            'not a handle',
            'way_too_long_for_a_handle',
        ]);

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ usernames: ['ryanfang95'] });
        expect(profiles.map((x) => [x.profileId, x.handle])).toEqual([['42', 'ryanfang95']]);
    });

    it('does not call X when no handle is valid', async () => {
        expect(await getProfilesByHandlesFromOfficial(['', 'bad handle'])).toEqual([]);
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
