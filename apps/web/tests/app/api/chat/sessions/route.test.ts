import { NextRequest } from 'next/server.js';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { DELETE, PATCH } from '#/app/api/chat/sessions/route.js';
import { EVE_HOST } from '#/helpers/eveProxy.js';

afterEach(() => vi.unstubAllGlobals());

function stubFetch() {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ ok: true, count: 2 }));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
}

describe('chat sessions bulk proxy', () => {
    test('forwards archive-all with its ?all=true query and body', async () => {
        const fetchMock = stubFetch();
        const request = new NextRequest('http://localhost/api/chat/sessions?all=true', {
            method: 'PATCH',
            headers: { Authorization: 'Bearer token' },
            body: JSON.stringify({ isArchived: true }),
        });

        const response = await PATCH(request);

        await expect(response.json()).resolves.toEqual({ ok: true, count: 2 });
        expect(fetchMock).toHaveBeenCalledWith(
            `${EVE_HOST}/api/sessions?all=true`,
            expect.objectContaining({
                method: 'PATCH',
                body: JSON.stringify({ isArchived: true }),
                headers: expect.objectContaining({ Authorization: 'Bearer token' }),
            }),
        );
    });

    test('forwards delete-all with its ?all=true query', async () => {
        const fetchMock = stubFetch();

        await DELETE(new NextRequest('http://localhost/api/chat/sessions?all=true', { method: 'DELETE' }));

        expect(fetchMock).toHaveBeenCalledWith(
            `${EVE_HOST}/api/sessions?all=true`,
            expect.objectContaining({ method: 'DELETE', body: undefined }),
        );
    });

    test('never adds ?all=true itself, so the agent refuses a call without it', async () => {
        const fetchMock = stubFetch();

        await DELETE(new NextRequest('http://localhost/api/chat/sessions', { method: 'DELETE' }));

        expect(fetchMock).toHaveBeenCalledWith(`${EVE_HOST}/api/sessions`, expect.anything());
    });
});
