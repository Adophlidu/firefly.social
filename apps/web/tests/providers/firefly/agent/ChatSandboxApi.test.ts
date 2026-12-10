import { afterEach, describe, expect, test, vi } from 'vitest';

import { probeChatSandboxReset, resetChatSandbox } from '#/providers/firefly/agent/ChatSandboxApi.js';
import { EveApiError } from '#/providers/firefly/agent/EveApi.js';

const { eveApiFetch } = vi.hoisted(() => ({ eveApiFetch: vi.fn() }));

vi.mock('#/providers/firefly/agent/EveApi.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/providers/firefly/agent/EveApi.js')>()),
    eveHost: () => 'https://agent.test',
    eveAuthHeaders: async () => ({ Authorization: 'Bearer tok' }),
    eveApiFetch,
}));

afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

describe('probeChatSandboxReset', () => {
    test('sends an empty body, which resets nothing', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 400 }));
        vi.stubGlobal('fetch', fetchMock);

        await probeChatSandboxReset();

        expect(fetchMock).toHaveBeenCalledWith(
            'https://agent.test/api/sandbox/reset',
            expect.objectContaining({
                method: 'POST',
                headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
                body: '{}',
            }),
        );
    });

    test.each([
        [400, true],
        [404, false],
        [401, false],
        [403, false],
    ])('status %i means supported: %s', async (status, expected) => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status })));
        await expect(probeChatSandboxReset()).resolves.toBe(expected);
    });
});

describe('resetChatSandbox', () => {
    test('posts the mode and returns the result', async () => {
        eveApiFetch.mockResolvedValue({ ok: true, mode: 'restart', found: true });

        await expect(resetChatSandbox('restart')).resolves.toMatchObject({ mode: 'restart', found: true });
        expect(eveApiFetch).toHaveBeenCalledWith(
            '/api/sandbox/reset',
            expect.objectContaining({ method: 'POST', body: JSON.stringify({ mode: 'restart' }) }),
        );
    });

    test.each([
        ['a timeout', new DOMException('timed out', 'TimeoutError')],
        ['a dropped connection', new TypeError('Failed to fetch')],
    ])('resends once after %s', async (_, error) => {
        eveApiFetch.mockRejectedValueOnce(error).mockResolvedValueOnce({ ok: true, mode: 'rebuild', found: true });

        await expect(resetChatSandbox('rebuild')).resolves.toMatchObject({ mode: 'rebuild' });
        expect(eveApiFetch).toHaveBeenCalledTimes(2);
    });

    test('does not resend after a server error', async () => {
        eveApiFetch.mockRejectedValue(new EveApiError('sandbox provider failed', 502));

        await expect(resetChatSandbox('restart')).rejects.toMatchObject({ status: 502 });
        expect(eveApiFetch).toHaveBeenCalledTimes(1);
    });
});
