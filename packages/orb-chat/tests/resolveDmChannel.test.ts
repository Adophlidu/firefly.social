import { beforeEach, describe, expect, test, vi } from 'vitest';

import { createOrbChatClient, type OrbChatClient } from '#/client.js';

const account = '0xViewer';
const fetchMock = vi.fn();

function jsonResponse(payload: unknown) {
    return new Response(JSON.stringify(payload), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

function requestedActions() {
    const calls = fetchMock.mock.calls as Array<[string, RequestInit]>;
    return calls.map(([url]) => url.split('/').pop());
}

let client: OrbChatClient;

describe('resolveDmChannel', () => {
    beforeEach(() => {
        fetchMock.mockReset();
        client = createOrbChatClient({
            getToken: () => 'token',
            refreshToken: () => null,
            fetch: fetchMock,
        });
    });

    test('reuses the channel returned for the other Lens account', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: { id: 'existing' } }));

        await expect(client.resolveDmChannel(account, '0xtarget')).resolves.toMatchObject({ id: 'existing' });
        expect(requestedActions()).toEqual(['get-chat-channel']);
    });

    test('creates the channel when the other Lens account has none', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: null }))
            .mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', channelId: 'created' }))
            .mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: { id: 'created' } }));

        await expect(client.resolveDmChannel(account, '0xTarget')).resolves.toMatchObject({ id: 'created' });
        expect(requestedActions()).toEqual(['get-chat-channel', 'create-chat', 'get-chat-channel']);
    });

    test('deduplicates concurrent channel creation', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: null }))
            .mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', channelId: 'created' }))
            .mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: { id: 'created' } }));

        const firstResolution = client.resolveDmChannel(account, '0xTarget');
        const secondResolution = client.resolveDmChannel('0xviewer', '0xtarget');

        expect(firstResolution).toBe(secondResolution);
        await expect(firstResolution).resolves.toMatchObject({ id: 'created' });
        expect(fetchMock).toHaveBeenCalledTimes(3);
    });

    test('raises when the created channel cannot be read back', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: null }))
            .mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', channelId: 'created' }))
            .mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: null }));

        await expect(client.resolveDmChannel(account, '0xTarget')).rejects.toMatchObject({
            route: 'get-chat-channel',
        });
    });
});
