import { afterEach, describe, expect, it, vi } from 'vitest';

import { updateLensProfileViaSocialApi } from '#/providers/lens/lensSocialApi.js';

vi.mock('#/providers/lens/SessionHolder.js', () => ({
    lensSessionHolder: {
        sessionRequired: { token: 'lens-access-token' },
    },
}));

vi.mock('#/providers/lens/ensureLensSessionIsValid.js', () => ({
    ensureLensSessionIsValid: (session: unknown) => Promise.resolve(session),
}));

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }));

vi.mock('#/helpers/fetch.js', () => ({ fetch: (...args: unknown[]) => fetchMock(...args) }));

afterEach(() => {
    vi.restoreAllMocks();
});

describe('lensSocialApi', () => {
    it('updates Lens profile metadata through social-api', async () => {
        fetchMock
            .mockReset()
            .mockResolvedValue(
                new Response(JSON.stringify({ success: true, data: { updated: true } }), { status: 200 }),
            );

        await expect(updateLensProfileViaSocialApi({ displayName: 'Leif', bio: 'Builder' })).resolves.toBe(true);

        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toBe('https://firefly-graph.r2d2.to/v1/profiles/lens/me');
        expect(init.method).toBe('PUT');
        expect(JSON.parse(init.body as string)).toEqual({ displayName: 'Leif', bio: 'Builder' });
    });
});
