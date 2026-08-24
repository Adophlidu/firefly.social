import { afterEach, describe, expect, it, vi } from 'vitest';

import { EVE_HOST } from '#/constants.js';
import { cancelSession, fetchFollowupSuggestions } from '#/lib/api.js';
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

describe('fetchFollowupSuggestions', () => {
    it('POSTs the suggestions route and returns the parsed body', async () => {
        const fetchMock = vi.fn(async () => ({
            json: async () => ({
                ok: true,
                turnId: 'turn_01',
                sequence: 3,
                suggestions: ['Lens ecosystem growth', 'Compare decentralized social protocols'],
                source: 'generated',
            }),
        }));
        vi.stubGlobal('fetch', fetchMock);

        const result = await fetchFollowupSuggestions('wrun_abc');

        expect(fetchMock).toHaveBeenCalledWith(`${EVE_HOST}/api/sessions/wrun_abc/suggestions`, {
            method: 'POST',
            headers: { Authorization: 'Bearer t' },
        });
        expect(result).toEqual({
            ok: true,
            turnId: 'turn_01',
            sequence: 3,
            suggestions: ['Lens ecosystem growth', 'Compare decentralized social protocols'],
            source: 'generated',
        });
    });

    it('throws when the route answers ok: false', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => ({ json: async () => ({ ok: false, error: 'No such session.' }) })),
        );

        await expect(fetchFollowupSuggestions('wrun_missing')).rejects.toThrow('No such session.');
    });
});
