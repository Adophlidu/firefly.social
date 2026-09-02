import { SessionType, Source } from '@dimensiondev/enums';
import { DmAuthenticationError } from '@dimensiondev/orb-chat';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getChannelCounters } from '#/providers/orb/chat/client.js';

const { captureExceptionMock, getSessionMock, refreshLensSessionMock, updateSessionMock } = vi.hoisted(() => ({
    captureExceptionMock: vi.fn(),
    getSessionMock: vi.fn(),
    refreshLensSessionMock: vi.fn(),
    updateSessionMock: vi.fn(),
}));

vi.mock('@dimensiondev/exception-tracker', () => ({
    captureException: (...args: unknown[]) => captureExceptionMock(...args),
    ExceptionId: { RUNTIME_ERROR: 'RUNTIME_ERROR' },
}));
vi.mock('#/helpers/getSessionFromStorage.js', () => ({
    getSessionFromStorage: (...args: unknown[]) => getSessionMock(...args),
}));
vi.mock('#/helpers/updateCurrentSessionToStorage.js', () => ({
    updateCurrentSessionToStorage: (...args: unknown[]) => updateSessionMock(...args),
}));
vi.mock('#/providers/lens/refreshLensSession.js', () => ({
    refreshLensSession: (...args: unknown[]) => refreshLensSessionMock(...args),
}));

const account = '0xC5B11b782856bd04B1441fF11C9f5B564C077c97';
const fetchMock = vi.fn();

function jsonResponse(payload: unknown, status = 200) {
    return new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
}

function accessTokenOfCall(index: number) {
    const [, init] = fetchMock.mock.calls[index] as [string, RequestInit];
    return (init.headers as Record<string, string>)['x-access-token'];
}

describe('Orb chat client wiring', () => {
    beforeEach(() => {
        fetchMock.mockReset();
        captureExceptionMock.mockReset();
        getSessionMock.mockReset().mockReturnValue({ address: account, token: 'lens-access-token' });
        refreshLensSessionMock.mockReset();
        updateSessionMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('authenticates with the Lens session held in storage', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: { total_unread_count: 2 } }));

        await expect(getChannelCounters(account)).resolves.toMatchObject({ total_unread_count: 2 });
        expect(getSessionMock).toHaveBeenCalledWith(SessionType.Lens);
        expect(accessTokenOfCall(0)).toBe('Bearer lens-access-token');
    });

    it('treats a session for another account as no session', async () => {
        getSessionMock.mockReturnValue({ address: '0xsomeoneelse', token: 'other-access-token' });

        await expect(getChannelCounters(account)).rejects.toBeInstanceOf(DmAuthenticationError);
        expect(fetchMock).not.toHaveBeenCalled();
        expect(refreshLensSessionMock).not.toHaveBeenCalled();
        // Signed-out and account-switched must stay distinguishable in telemetry.
        expect(captureExceptionMock).toHaveBeenCalledWith(
            'RUNTIME_ERROR',
            expect.objectContaining({ message: 'The active Lens account changed.' }),
            { handler: 'orb.refreshActiveLensSession', op: 'account-changed' },
        );
    });

    it('reports a missing session apart from an account switch', async () => {
        getSessionMock.mockReturnValue(null);

        await expect(getChannelCounters(account)).rejects.toBeInstanceOf(DmAuthenticationError);
        expect(captureExceptionMock).toHaveBeenCalledWith(
            'RUNTIME_ERROR',
            expect.objectContaining({ message: 'No active Lens session.' }),
            { handler: 'orb.refreshActiveLensSession', op: 'signed-out' },
        );
    });

    it('persists a refreshed Lens session and replays the request with the new token', async () => {
        const session = { address: account, token: 'lens-access-token' };
        const refreshed = { address: account, token: 'refreshed-token' };
        getSessionMock.mockReturnValue(session);
        refreshLensSessionMock.mockResolvedValue(refreshed);
        fetchMock
            .mockResolvedValueOnce(jsonResponse({ status: 'FAILED', msg: 'Expired auth token' }))
            .mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: { total_unread_count: 0 } }));

        await expect(getChannelCounters(account)).resolves.toMatchObject({ total_unread_count: 0 });
        expect(refreshLensSessionMock).toHaveBeenCalledWith(session);
        expect(updateSessionMock).toHaveBeenCalledWith(Source.Lens, refreshed);
        expect(accessTokenOfCall(1)).toBe('Bearer refreshed-token');
    });

    it('reports a failed refresh and surfaces an auth error', async () => {
        refreshLensSessionMock.mockRejectedValue(new Error('refresh failed'));
        fetchMock.mockImplementation(() => jsonResponse({ status: 'FAILED', msg: 'Expired auth token' }));

        await expect(getChannelCounters(account)).rejects.toBeInstanceOf(DmAuthenticationError);
        expect(updateSessionMock).not.toHaveBeenCalled();
        expect(captureExceptionMock).toHaveBeenCalledWith('RUNTIME_ERROR', expect.any(Error), {
            handler: 'orb.refreshActiveLensSession',
            op: 'refresh-failed',
        });
    });
});
