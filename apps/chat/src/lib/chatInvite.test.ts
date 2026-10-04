import { afterEach, describe, expect, it, vi } from 'vitest';

import { getAuthHeaders } from '#/lib/auth.js';
import { fetchChatInviteUrl } from '#/lib/chatInvite.js';

vi.mock('#/lib/auth.js', () => ({
    getAuthHeaders: vi.fn(async () => ({ Authorization: 'Bearer t' })),
}));

function stubAccessResponse(ok: boolean, body: unknown) {
    const fetchMock = vi.fn(async () => ({ ok, json: async () => body }));
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', { location: { origin: 'https://firefly.social' } });
    return fetchMock;
}

afterEach(() => {
    vi.unstubAllGlobals();
    vi.mocked(getAuthHeaders).mockResolvedValue({ Authorization: 'Bearer t' });
});

describe('fetchChatInviteUrl', () => {
    it('builds the invite url from the server path', async () => {
        const fetchMock = stubAccessResponse(true, {
            success: true,
            data: { whitelisted: true, invitePath: '/chat?invite=2296550846' },
        });

        await expect(fetchChatInviteUrl()).resolves.toBe('https://firefly.social/chat?invite=2296550846');
        expect(fetchMock).toHaveBeenCalledWith('/api/chat/access', { headers: { Authorization: 'Bearer t' } });
    });

    it('returns null when the user may not invite', async () => {
        stubAccessResponse(true, { success: true, data: { whitelisted: true, invitePath: null } });
        await expect(fetchChatInviteUrl()).resolves.toBeNull();
    });

    it('returns null when the request fails', async () => {
        stubAccessResponse(false, { success: false, error: { message: 'Invalid Firefly token.' } });
        await expect(fetchChatInviteUrl()).resolves.toBeNull();
    });

    it('skips the request when signed out', async () => {
        vi.mocked(getAuthHeaders).mockResolvedValue({});
        const fetchMock = stubAccessResponse(true, {});

        await expect(fetchChatInviteUrl()).resolves.toBeNull();
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
