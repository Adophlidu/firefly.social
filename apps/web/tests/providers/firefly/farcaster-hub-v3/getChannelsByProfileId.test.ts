import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchJson } from '#/helpers/fetchJson.js';
import { getChannelsByProfileId } from '#/providers/firefly/farcaster-hub-v3/getChannelsByProfileId.js';

vi.mock('#/helpers/fetchJson.js', () => ({
    fetchJson: vi.fn(),
}));

const mockedFetchJson = vi.mocked(fetchJson);

describe('getChannelsByProfileId (farcaster-hub-v3)', () => {
    beforeEach(() => {
        mockedFetchJson.mockReset();
        mockedFetchJson.mockResolvedValue({ data: { channels: [], cursor: '' } });
    });

    it('omits the cursor param on the initial page (id "0")', async () => {
        await getChannelsByProfileId('2850214', createIndicator(undefined, undefined, 10));

        const url = mockedFetchJson.mock.calls[0][0] as string;
        expect(url).toContain('/v3/farcaster-hub/active_channels');
        expect(url).not.toContain('cursor=');
    });

    it('forwards a real cursor on subsequent pages', async () => {
        await getChannelsByProfileId('2850214', createIndicator(undefined, 'next-page-cursor', 10));

        const url = mockedFetchJson.mock.calls[0][0] as string;
        expect(url).toContain('cursor=next-page-cursor');
    });
});
