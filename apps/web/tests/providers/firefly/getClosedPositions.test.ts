import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getClosedPositions } from '#/providers/firefly/prediction/getClosedPositions.js';

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }));

vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: { fetch: fetchMock },
}));
vi.mock('#/settings/index.js', () => ({
    settings: { FIREFLY_ROOT_URL: 'https://api.example' },
}));

beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ code: 0, data: [] });
});

describe('getClosedPositions', () => {
    test('passes the server-supported TIMESTAMP sort through to the API', async () => {
        await getClosedPositions({ address: '0xabc', sortBy: 'TIMESTAMP', sortDirection: 'DESC' });

        const url = String(fetchMock.mock.calls[0]?.[0]);
        expect(url).toContain('sortBy=TIMESTAMP');
        expect(url).toContain('sortDirection=DESC');
    });

    test('still drops client-side-only sort values the API does not support', async () => {
        await getClosedPositions({ address: '0xabc', sortBy: 'REALIZEDPNL', sortDirection: 'DESC' });

        const url = String(fetchMock.mock.calls[0]?.[0]);
        expect(url).not.toContain('sortBy=');
    });
});
