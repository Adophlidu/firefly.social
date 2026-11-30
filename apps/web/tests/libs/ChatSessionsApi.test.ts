import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/auth', () => ({
    FireflyAuthClient: class FireflyAuthClient {
        getAccessToken = async () => 'chat-token';
    },
}));

vi.mock('@dimensiondev/enums', () => ({
    STATUS: { Enabled: 'enabled', Disabled: 'disabled' },
}));

vi.mock('@dimensiondev/envs/web', () => ({
    envs: { external: { NEXT_PUBLIC_FIREFLY_JWT_V3: 'enabled' } },
}));

vi.mock('#/settings/index.js', () => ({
    settings: { FIREFLY_ROOT_URL: 'https://api-dev.firefly.land', EVE_HOST: 'https://staging-agent.firefly.land' },
}));

import { listChatSessions, listChatShares } from '#/libs/ChatSessionsApi.js';

beforeEach(() => {
    vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(
            new Response(JSON.stringify({ ok: true, sessions: [], shares: [] }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            }),
        ),
    );
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

describe('ChatSessionsApi', () => {
    test('lists archived sessions against the eve host with the Firefly bearer', async () => {
        await listChatSessions({ archived: true });

        const fetchMock = vi.mocked(fetch);
        expect(fetchMock).toHaveBeenCalledWith(
            expect.stringMatching(/\/api\/sessions\?archived=true/),
            expect.objectContaining({
                headers: expect.objectContaining({ Authorization: 'Bearer chat-token' }),
            }),
        );
        expect(String(fetchMock.mock.calls[0]?.[0])).not.toContain('/api/chat/');
    });

    test('lists bookmarked sessions with bookmarked=true and the page size', async () => {
        await listChatSessions({ bookmarked: true, cursor: '40' });

        const url = new URL(String(vi.mocked(fetch).mock.calls[0]?.[0]));
        expect(url.pathname).toBe('/api/sessions');
        expect(url.searchParams.get('bookmarked')).toBe('true');
        expect(url.searchParams.get('archived')).toBeNull();
        expect(url.searchParams.get('limit')).toBe('40');
        expect(url.searchParams.get('cursor')).toBe('40');
    });

    test('lists shares against the eve host with the Firefly bearer', async () => {
        await listChatShares();

        const fetchMock = vi.mocked(fetch);
        expect(fetchMock).toHaveBeenCalledWith(
            expect.stringMatching(/\/api\/shares$/),
            expect.objectContaining({
                headers: expect.objectContaining({ Authorization: 'Bearer chat-token' }),
            }),
        );
        expect(String(fetchMock.mock.calls[0]?.[0])).not.toContain('/api/chat/');
    });
});
