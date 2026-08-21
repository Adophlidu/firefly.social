import { afterEach, describe, expect, it, vi } from 'vitest';

import { EVE_HOST } from '#/constants.js';
import { cancelSession } from '#/lib/api.js';
import { getAuthHeaders } from '#/lib/auth.js';

vi.mock('#/lib/auth.js', () => ({
    getAuthHeaders: vi.fn(async () => ({ Authorization: 'Bearer t' })),
}));

afterEach(() => {
    vi.unstubAllGlobals();
    vi.mocked(getAuthHeaders).mockResolvedValue({ Authorization: 'Bearer t' });
});

describe('cancelSession', () => {
    it('POSTs the cooperative cancel route for the session', async () => {
        const fetchMock = vi.fn(async () => ({ ok: true }));
        vi.stubGlobal('fetch', fetchMock);

        await cancelSession('wrun_abc/def');

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith(
            `${EVE_HOST}/eve/v1/session/${encodeURIComponent('wrun_abc/def')}/cancel`,
            {
                method: 'POST',
                headers: { Authorization: 'Bearer t' },
            },
        );
    });

    it('throws when the cancel route is not successful', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => ({ ok: false, status: 403 })),
        );

        await expect(cancelSession('wrun_abc')).rejects.toThrow('Cancel failed (403)');
    });
});
