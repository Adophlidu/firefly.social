import { ClientError } from 'eve/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EVE_HOST } from '#/constants.js';
import {
    ApiError,
    clearSession,
    compactSession,
    createShare,
    fetchFollowupSuggestions,
    getCredentials,
    getSessionHistory,
    getShare,
    listSkillCommands,
    putCredential,
    ShareNotFoundError,
    waitForSessionTitle,
} from '#/lib/api.js';
import { getAuthHeaders } from '#/lib/auth.js';
import { isSessionEndedError } from '#/lib/sessionEnded.js';

vi.mock('#/lib/auth.js', () => ({
    getAuthHeaders: vi.fn(async () => ({ Authorization: 'Bearer t' })),
}));

afterEach(() => {
    vi.unstubAllGlobals();
    vi.mocked(getAuthHeaders).mockResolvedValue({ Authorization: 'Bearer t' });
});

describe('session controls', () => {
    it('POSTs the id-addressed control route with no body', async () => {
        const fetchMock = vi.fn(async () => ({ ok: true }));
        vi.stubGlobal('fetch', fetchMock);

        await compactSession('wrun_abc/def');

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith(
            `${EVE_HOST}/eve/v1/session/${encodeURIComponent('wrun_abc/def')}/compact`,
            {
                method: 'POST',
                headers: { Authorization: 'Bearer t' },
            },
        );
    });

    it('throws when the control route is not successful', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => new Response('', { status: 403 })),
        );

        await expect(compactSession('wrun_abc')).rejects.toThrow('Server returned 403.');
    });

    it("carries the server's code, so an ended session is recognised", async () => {
        const body = JSON.stringify({
            ok: false,
            code: 'session_not_active',
            error: 'The session is no longer active.',
        });
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => new Response(body, { status: 409, headers: { 'content-type': 'application/json' } })),
        );

        const error = await clearSession('wrun_abc').catch((caught: unknown) => caught);
        expect(ClientError.is(error)).toBe(true);
        expect(error).toMatchObject({ status: 409, code: 'session_not_active' });
        expect(isSessionEndedError(error)).toBe(true);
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

    it('throws a status error when the body is not the agent envelope', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => ({ status: 502, json: async () => '<html>bad gateway</html>' })),
        );

        await expect(fetchFollowupSuggestions('wrun_abc')).rejects.toThrow('Request failed (502)');
    });
});

describe('getCredentials', () => {
    it('GETs the credentials route and returns providers and stored rows', async () => {
        const fetchMock = vi.fn(async () => ({
            json: async () => ({
                ok: true,
                providers: [
                    {
                        provider: 'okx_cex',
                        label: 'OKX exchange API key',
                        requiredFields: ['key', 'secret', 'passphrase'],
                        optionalFields: [],
                    },
                ],
                credentials: [],
            }),
        }));
        vi.stubGlobal('fetch', fetchMock);

        const result = await getCredentials();

        expect(fetchMock).toHaveBeenCalledWith(`${EVE_HOST}/api/credentials`, {
            headers: { Authorization: 'Bearer t' },
        });
        expect(result.providers[0].requiredFields).toEqual(['key', 'secret', 'passphrase']);
    });
});

describe('createShare', () => {
    it('POSTs turnIds when sharing one turn', async () => {
        const fetchMock = vi.fn(async () => ({
            json: async () => ({
                ok: true,
                share: {
                    shareId: 'kJ3nShareIdxxxxxxxxxx',
                    sessionId: 'wrun_abc',
                    title: 'BTC price',
                    turnIds: ['turn_01'],
                    createdAt: 'now',
                },
            }),
        }));
        vi.stubGlobal('fetch', fetchMock);

        const result = await createShare('wrun_abc', ['turn_01']);

        expect(fetchMock).toHaveBeenCalledWith(`${EVE_HOST}/api/sessions/wrun_abc/shares`, {
            method: 'POST',
            body: JSON.stringify({ turnIds: ['turn_01'] }),
            headers: { Authorization: 'Bearer t', 'Content-Type': 'application/json' },
        });
        expect(result.share.shareId).toBe('kJ3nShareIdxxxxxxxxxx');
    });

    it('POSTs an empty body when sharing the whole thread', async () => {
        const fetchMock = vi.fn(async () => ({
            json: async () => ({
                ok: true,
                share: { shareId: 'allTurnsShareIdxxxxxx', sessionId: 'wrun_abc', title: null, createdAt: 'now' },
            }),
        }));
        vi.stubGlobal('fetch', fetchMock);

        await createShare('wrun_abc');

        expect(fetchMock).toHaveBeenCalledWith(`${EVE_HOST}/api/sessions/wrun_abc/shares`, {
            method: 'POST',
            body: JSON.stringify({}),
            headers: { Authorization: 'Bearer t', 'Content-Type': 'application/json' },
        });
    });
});

describe('getShare', () => {
    it('GETs the public share route without auth headers', async () => {
        vi.mocked(getAuthHeaders).mockClear();
        const fetchMock = vi.fn(async () => ({
            json: async () => ({
                ok: true,
                share: { shareId: 'kJ3nShareIdxxxxxxxxxx', title: 'BTC price', createdAt: 'now' },
                events: [],
            }),
        }));
        vi.stubGlobal('fetch', fetchMock);

        const result = await getShare('kJ3nShareIdxxxxxxxxxx');

        expect(fetchMock).toHaveBeenCalledWith(`${EVE_HOST}/api/shares/kJ3nShareIdxxxxxxxxxx`);
        expect(getAuthHeaders).not.toHaveBeenCalled();
        expect(result.share.title).toBe('BTC price');
    });

    it('throws ShareNotFoundError on HTTP 404', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => ({ status: 404, json: async () => ({ ok: false, error: 'No such share.' }) })),
        );

        await expect(getShare('missing')).rejects.toBeInstanceOf(ShareNotFoundError);
    });
});

describe('putCredential', () => {
    it('PUTs the fields and passes resumeCallback through verbatim when given', async () => {
        const fetchMock = vi.fn(async () => ({
            json: async () => ({
                ok: true,
                credential: {
                    provider: 'okx_cex',
                    label: 'OKX exchange API key',
                    fields: { key: '••••d34d' },
                    updatedAt: 'now',
                },
                resumed: true,
            }),
        }));
        vi.stubGlobal('fetch', fetchMock);

        const result = await putCredential(
            'okx_cex',
            { key: 'k', secret: 's', passphrase: 'p' },
            'https://agent/eve/v1/connections/okx_cex/callback/tok',
        );

        expect(fetchMock).toHaveBeenCalledWith(`${EVE_HOST}/api/credentials/okx_cex`, {
            method: 'PUT',
            body: JSON.stringify({
                fields: { key: 'k', secret: 's', passphrase: 'p' },
                resumeCallback: 'https://agent/eve/v1/connections/okx_cex/callback/tok',
            }),
            headers: { Authorization: 'Bearer t', 'Content-Type': 'application/json' },
        });
        expect(result.resumed).toBe(true);
    });

    it('omits resumeCallback from the body when not given', async () => {
        const fetchMock = vi.fn(async () => ({
            json: async () => ({
                ok: true,
                credential: { provider: 'okx_cex', label: 'x', fields: {}, updatedAt: 'now' },
            }),
        }));
        vi.stubGlobal('fetch', fetchMock);

        await putCredential('okx_cex', { key: 'k' });

        expect(fetchMock).toHaveBeenCalledWith(
            `${EVE_HOST}/api/credentials/okx_cex`,
            expect.objectContaining({ body: JSON.stringify({ fields: { key: 'k' } }) }),
        );
    });

    it('throws the field-validation message when the route answers ok: false', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => ({ json: async () => ({ ok: false, error: 'Missing required field: passphrase' }) })),
        );

        await expect(putCredential('okx_cex', { key: 'k' })).rejects.toThrow('Missing required field: passphrase');
    });
});

describe('getSessionHistory', () => {
    it('loads the session history', async () => {
        const fetchMock = vi.fn(async () => ({
            status: 200,
            json: async () => ({ ok: true, session: {}, events: [], streamIndex: 3 }),
        }));
        vi.stubGlobal('fetch', fetchMock);

        const history = await getSessionHistory('wrun_1');

        expect(fetchMock).toHaveBeenCalledWith(`${EVE_HOST}/api/sessions/wrun_1/history`, {
            headers: { Authorization: 'Bearer t' },
        });
        expect(history.streamIndex).toBe(3);
    });

    it('asks for the lines after a cached stream cursor', async () => {
        const fetchMock = vi.fn(async () => ({
            status: 200,
            json: async () => ({ ok: true, session: {}, from: 42, events: [], streamIndex: 42 }),
        }));
        vi.stubGlobal('fetch', fetchMock);

        const history = await getSessionHistory('wrun_1', 42);

        expect(fetchMock).toHaveBeenCalledWith(`${EVE_HOST}/api/sessions/wrun_1/history?from=42`, {
            headers: { Authorization: 'Bearer t' },
        });
        expect(history.from).toBe(42);
    });

    it('omits a cursor that would ask for the whole thread', async () => {
        const fetchMock = vi.fn(async () => ({
            status: 200,
            json: async () => ({ ok: true, session: {}, events: [] }),
        }));
        vi.stubGlobal('fetch', fetchMock);

        await getSessionHistory('wrun_1', 0);

        expect(fetchMock).toHaveBeenCalledWith(`${EVE_HOST}/api/sessions/wrun_1/history`, {
            headers: { Authorization: 'Bearer t' },
        });
    });

    it('rejects with the HTTP status so a 404 can be told apart', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => ({ status: 404, json: async () => ({ ok: false, error: 'No such session.' }) })),
        );

        const error = await getSessionHistory('wrun_1').catch((caught: unknown) => caught);

        expect(error).toBeInstanceOf(ApiError);
        expect(error).toMatchObject({ status: 404, message: 'No such session.' });
    });
});

describe('waitForSessionTitle', () => {
    it('holds the title route and returns its title', async () => {
        const fetchMock = vi.fn(async () => ({ status: 200, json: async () => ({ ok: true, title: 'BTC price' }) }));
        vi.stubGlobal('fetch', fetchMock);
        const controller = new AbortController();

        await expect(waitForSessionTitle('s/1', controller.signal)).resolves.toBe('BTC price');

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith(`${EVE_HOST}/api/sessions/${encodeURIComponent('s/1')}/title?wait=1`, {
            signal: controller.signal,
            headers: { Authorization: 'Bearer t' },
        });
    });

    it('falls back to one history read when the route fails', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce({ status: 404, json: async () => ({ ok: false, error: 'Not found' }) })
            .mockResolvedValueOnce({
                status: 200,
                json: async () => ({ ok: true, session: { title: 'From history' }, events: [] }),
            });
        vi.stubGlobal('fetch', fetchMock);

        await expect(waitForSessionTitle('s1')).resolves.toBe('From history');
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(fetchMock.mock.calls[1]?.[0]).toBe(`${EVE_HOST}/api/sessions/s1/history`);
    });

    it('rethrows an abort without falling back', async () => {
        const controller = new AbortController();
        const fetchMock = vi.fn(async () => {
            controller.abort();
            throw new DOMException('Aborted', 'AbortError');
        });
        vi.stubGlobal('fetch', fetchMock);

        await expect(waitForSessionTitle('s1', controller.signal)).rejects.toThrow('Aborted');
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });
});

describe('listSkillCommands', () => {
    it('keeps only live skills, with their title and argument hint when they have them', async () => {
        const body = JSON.stringify({
            ok: true,
            skills: [
                { name: 'pdf', description: 'Work with PDFs', status: 'active', argumentHint: '[file] [pages]' },
                { name: 'weekly-report', description: 'Weekly report', status: 'active', title: '周报助手' },
                { name: 'draft-only', description: 'Not live yet', status: 'draft' },
            ],
            installs: [],
        });
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => new Response(body, { status: 200 })),
        );

        await expect(listSkillCommands()).resolves.toEqual([
            { name: 'pdf', description: 'Work with PDFs', argumentHint: '[file] [pages]' },
            { name: 'weekly-report', description: 'Weekly report', title: '周报助手' },
        ]);
    });
});
