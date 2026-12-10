import { Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FireflyAlreadyBoundError } from '#/constants/error.js';

const mocks = vi.hoisted(() => ({
    session: undefined as unknown,
    bind: vi.fn(),
    restore: vi.fn(),
    captureException: vi.fn(),
    captureAccountBindSuccessEvent: vi.fn(),
    captureAccountBindConflictEvent: vi.fn(),
}));

vi.mock('@dimensiondev/exception-tracker', () => ({
    captureException: mocks.captureException,
    ExceptionId: { CUSTOM_ERROR: 'custom_error' },
}));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: {
        get session() {
            return mocks.session;
        },
        assertSession: vi.fn(() => ({ token: 'existing' })),
    },
}));
vi.mock('#/providers/telemetry/captureAccountEvent.js', () => ({
    captureAccountBindSuccessEvent: mocks.captureAccountBindSuccessEvent,
    captureAccountBindConflictEvent: mocks.captureAccountBindConflictEvent,
}));
vi.mock('#/services/bindFireflySession.js', () => ({ bindFireflySession: mocks.bind }));
vi.mock('#/services/restoreFireflySession.js', () => ({ restoreFireflySession: mocks.restore }));

const { bindOrRestoreFireflySession } = await import('#/services/bindOrRestoreFireflySession.js');

const socialSession = { profileId: '1', type: 'Twitter' } as Parameters<typeof bindOrRestoreFireflySession>[0];

describe('bindOrRestoreFireflySession', () => {
    beforeEach(() => {
        mocks.bind.mockReset();
        mocks.restore.mockReset();
        mocks.captureException.mockReset();
        mocks.captureAccountBindSuccessEvent.mockReset();
        mocks.captureAccountBindConflictEvent.mockReset();
    });

    it('restores without reporting when no firefly session exists (fresh signup)', async () => {
        mocks.session = undefined;
        mocks.restore.mockResolvedValueOnce({ token: 'restored' });

        const result = await bindOrRestoreFireflySession(socialSession);

        expect(result).toEqual({ token: 'restored' });
        expect(mocks.bind).not.toHaveBeenCalled();
        expect(mocks.captureException).not.toHaveBeenCalled();
    });

    it('binds to the existing firefly session and records bind success telemetry', async () => {
        mocks.session = { token: 'existing' };
        mocks.bind.mockResolvedValueOnce(undefined);

        const result = await bindOrRestoreFireflySession(socialSession);

        expect(result).toEqual({ token: 'existing' });
        expect(mocks.bind).toHaveBeenCalledOnce();
        expect(mocks.restore).not.toHaveBeenCalled();
        expect(mocks.captureAccountBindSuccessEvent).toHaveBeenCalledWith('Twitter');
    });

    it('rethrows FireflyAlreadyBoundError without reporting an exception or falling back to restore', async () => {
        mocks.session = { token: 'existing' };
        const conflict = new FireflyAlreadyBoundError(Source.Bsky, 'did:plc:abc');
        mocks.bind.mockRejectedValueOnce(conflict);

        await expect(bindOrRestoreFireflySession(socialSession)).rejects.toBe(conflict);

        expect(mocks.captureException).not.toHaveBeenCalled();
        expect(mocks.restore).not.toHaveBeenCalled();
        expect(mocks.captureAccountBindConflictEvent).toHaveBeenCalledWith('Twitter', 'submit');
    });

    it('reports unexpected bind failures and rethrows without falling back to restore (keeps current session)', async () => {
        mocks.session = { token: 'existing' };
        const error = new Error('Fail to binding with bsky');
        mocks.bind.mockRejectedValueOnce(error);

        await expect(bindOrRestoreFireflySession(socialSession)).rejects.toBe(error);

        expect(mocks.captureException).toHaveBeenCalledOnce();
        expect(mocks.restore).not.toHaveBeenCalled();
    });

    // Safari rejects an aborted fetch with a DOMException named AbortError, message "Fetch is aborted".
    it('rethrows an abort without reporting it', async () => {
        mocks.session = { token: 'existing' };
        const abort = new DOMException('Fetch is aborted', 'AbortError');
        mocks.bind.mockRejectedValueOnce(abort);

        await expect(bindOrRestoreFireflySession(socialSession)).rejects.toBe(abort);
        expect(mocks.captureException).not.toHaveBeenCalled();
        expect(mocks.restore).not.toHaveBeenCalled();
    });
});
