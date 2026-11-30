import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    session: undefined as unknown,
    bind: vi.fn(),
    restore: vi.fn(),
    captureException: vi.fn(),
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
vi.mock('#/services/bindFireflySession.js', () => ({ bindFireflySession: mocks.bind }));
vi.mock('#/services/restoreFireflySession.js', () => ({ restoreFireflySession: mocks.restore }));

const { bindOrRestoreFireflySession } = await import('#/services/bindOrRestoreFireflySession.js');

const socialSession = { profileId: '1', type: 'Twitter' } as Parameters<typeof bindOrRestoreFireflySession>[0];

describe('bindOrRestoreFireflySession', () => {
    beforeEach(() => {
        mocks.bind.mockReset();
        mocks.restore.mockReset();
        mocks.captureException.mockReset();
    });

    it('restores without reporting when no firefly session exists (fresh signup)', async () => {
        mocks.session = undefined;
        mocks.restore.mockResolvedValueOnce({ token: 'restored' });

        const result = await bindOrRestoreFireflySession(socialSession);

        expect(result).toEqual({ token: 'restored' });
        expect(mocks.bind).not.toHaveBeenCalled();
        expect(mocks.captureException).not.toHaveBeenCalled();
    });

    it('binds to the existing firefly session', async () => {
        mocks.session = { token: 'existing' };
        mocks.bind.mockResolvedValueOnce(undefined);

        await bindOrRestoreFireflySession(socialSession);

        expect(mocks.bind).toHaveBeenCalledOnce();
        expect(mocks.restore).not.toHaveBeenCalled();
    });

    it('reports bind failures and falls back to restore', async () => {
        mocks.session = { token: 'existing' };
        mocks.bind.mockRejectedValueOnce(new Error('bind failed'));
        mocks.restore.mockResolvedValueOnce({ token: 'restored' });

        const result = await bindOrRestoreFireflySession(socialSession);

        expect(result).toEqual({ token: 'restored' });
        expect(mocks.captureException).toHaveBeenCalledOnce();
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
