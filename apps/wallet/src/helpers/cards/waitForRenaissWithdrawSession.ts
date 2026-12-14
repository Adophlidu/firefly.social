import {
    RENAISS_WITHDRAW_SESSION_POLL_INTERVAL,
    RENAISS_WITHDRAW_SESSION_POLL_TIMEOUT,
} from '@dimensiondev/renaiss/constants';
import type { RenaissWithdrawSession } from '@dimensiondev/renaiss/types';
import { delay } from '@dimensiondev/utils/delay';

import { getRenaissWithdrawSession } from '#/providers/renaiss/renaissApi.js';

/** The backend gave up before broadcasting (`status: 'failed'`); `errorType` says why. */
class RenaissWithdrawSessionFailedError extends Error {
    override name = 'RenaissWithdrawSessionFailedError';

    constructor(readonly session: RenaissWithdrawSession) {
        super(session.errorType ? `Withdrawal failed: ${session.errorType}` : 'Withdrawal failed before it was sent.');
    }
}

/** No hash within `timeout`: the withdrawal is still queued (or being reconciled), not failed. */
export class RenaissWithdrawSessionTimeoutError extends Error {
    override name = 'RenaissWithdrawSessionTimeoutError';

    constructor(readonly session: RenaissWithdrawSession | null) {
        super('Timed out waiting for the withdrawal to be sent.');
    }
}

interface WaitForRenaissWithdrawSessionOptions {
    interval?: number;
    timeout?: number;
}

/**
 * Polls `GET wallet/withdraw/sessions/:sessionId` every `interval` until the session carries the
 * transaction hash (the chain status is then polled with `waitForRenaissTransferStatus`). A
 * `failed` session rejects with `RenaissWithdrawSessionFailedError`; `submission_unknown` (a lost
 * broadcast answer the backend reconciles) and every other state keep polling; read errors (a
 * dropped connection, a session not visible yet) only mean "keep polling". Rejects with
 * `RenaissWithdrawSessionTimeoutError` after `timeout`.
 */
export async function waitForRenaissWithdrawSession(
    sessionId: string,
    {
        interval = RENAISS_WITHDRAW_SESSION_POLL_INTERVAL,
        timeout = RENAISS_WITHDRAW_SESSION_POLL_TIMEOUT,
    }: WaitForRenaissWithdrawSessionOptions = {},
): Promise<RenaissWithdrawSession & { hash: string }> {
    const deadline = Date.now() + timeout;
    let last: RenaissWithdrawSession | null = null;

    for (;;) {
        try {
            const session = await getRenaissWithdrawSession(sessionId);
            last = session;
            if (session.hash) return { ...session, hash: session.hash };
            if (session.status === 'failed') throw new RenaissWithdrawSessionFailedError(session);
        } catch (error) {
            if (error instanceof RenaissWithdrawSessionFailedError) throw error;
        }

        if (Date.now() >= deadline) throw new RenaissWithdrawSessionTimeoutError(last);
        await delay(interval);
    }
}
