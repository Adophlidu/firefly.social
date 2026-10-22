import { afterEach, describe, expect, it, vi } from 'vitest';

import type { TxHash } from '@lens-protocol/client';

import { LensSession } from '#/providers/lens/Session.js';
import { createLensTransactionWaiter } from '#/providers/lens/lensTransactionApi.js';

const mocks = vi.hoisted(() => ({
    fetchJson: vi.fn(),
    refreshLensSession: vi.fn(),
}));

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson: mocks.fetchJson }));
vi.mock('#/providers/lens/refreshLensSession.js', () => ({ refreshLensSession: mocks.refreshLensSession }));

afterEach(() => {
    vi.clearAllMocks();
});

describe('lensTransactionApi', () => {
    it('updates the caller session when transaction polling refreshes', async () => {
        const session = new LensSession(
            '0xaccount',
            'old-access-token',
            0,
            1,
            'old-refresh-token',
            '0xaddress',
            'old-id-token',
        );
        const refreshedSession = new LensSession(
            '0xaccount',
            'new-access-token',
            3,
            4,
            'new-refresh-token',
            '0xnew-address',
            'new-id-token',
        );
        mocks.refreshLensSession.mockResolvedValue(refreshedSession);
        mocks.fetchJson
            .mockResolvedValueOnce({ errors: [{ extensions: { code: 'UNAUTHENTICATED' } }] })
            .mockResolvedValueOnce({ data: { value: { __typename: 'FinishedTransactionStatus' } } });

        const onSessionRefreshed = vi.fn();
        const waitForTransaction = createLensTransactionWaiter(session, onSessionRefreshed);
        await waitForTransaction('0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' as TxHash);

        expect(session.token).toBe('old-access-token');
        expect(onSessionRefreshed).toHaveBeenCalledWith(refreshedSession);
        expect((mocks.fetchJson.mock.calls[1]?.[1] as RequestInit).headers).toEqual({
            'X-Access-Token': 'new-access-token',
        });
    });

    it('copies every refreshed credential when a caller explicitly updates a retained session', () => {
        const session = new LensSession(
            '0xaccount',
            'old-access-token',
            0,
            1,
            'old-refresh-token',
            '0xold-address',
            'old-id-token',
        );
        const refreshedSession = new LensSession(
            '0xaccount',
            'new-access-token',
            3,
            4,
            'new-refresh-token',
            '0xnew-address',
            'new-id-token',
        );

        session.updateCredentialsFrom(refreshedSession);

        expect(session).toMatchObject(refreshedSession);
    });
});
