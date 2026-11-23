import { ClientError, ClientSessionStrandedError, SessionNotActiveError } from 'eve/client';
import { describe, expect, it } from 'vitest';

import { isSessionEndedError } from '#/lib/sessionEnded.js';

const body = (code: string) => JSON.stringify({ ok: false, code, error: 'The session is no longer active.' });

describe('isSessionEndedError', () => {
    it('matches a session that is no longer active, however eve reports it', () => {
        expect(isSessionEndedError(new SessionNotActiveError())).toBe(true);
        expect(isSessionEndedError(new ClientError(409, body('session_not_active')))).toBe(true);
        expect(
            isSessionEndedError(
                new ClientSessionStrandedError(409, body('session_stranded'), undefined, { eveVersion: '0.80.1' }),
            ),
        ).toBe(true);
        expect(isSessionEndedError(new ClientError(409, body('session_stranded')))).toBe(true);
        expect(isSessionEndedError(new Error('send failed', { cause: new SessionNotActiveError() }))).toBe(true);
    });

    it('leaves a retryable not-ready session and other failures alone', () => {
        expect(isSessionEndedError(new SessionNotActiveError({ retryable: true }))).toBe(false);
        expect(isSessionEndedError(new ClientError(409, body('session_not_ready')))).toBe(false);
        expect(isSessionEndedError(new ClientError(402, body('insufficient_credits')))).toBe(false);
        expect(isSessionEndedError(new ClientError(500, 'boom'))).toBe(false);
        expect(isSessionEndedError(new Error('network'))).toBe(false);
        expect(isSessionEndedError(undefined)).toBe(false);
    });
});
