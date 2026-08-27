import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    buildSession: vi.fn(),
    fireflySessionHolder: { session: null as object | null },
    getLensAccount: vi.fn(),
}));

vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: mocks.fireflySessionHolder,
}));
vi.mock('#/providers/firefly/lens-account/getLensAccount.js', () => ({
    getLensAccount: mocks.getLensAccount,
}));
vi.mock('#/providers/firefly-lens/buildFireflyLensSessionFromResponse.js', () => ({
    buildFireflyLensSessionFromResponse: mocks.buildSession,
}));
vi.mock('#/libs/Logger.js', () => ({ logger: { warn: vi.fn() } }));

import { fetchFireflyLensSession } from '#/providers/firefly-lens/fetchFireflyLensSession.js';

describe('fetchFireflyLensSession', () => {
    beforeEach(() => {
        mocks.fireflySessionHolder.session = null;
        mocks.getLensAccount.mockReset();
        mocks.buildSession.mockReset();
    });

    test('does not probe the private account endpoint without a real Firefly session', async () => {
        await expect(fetchFireflyLensSession()).resolves.toBeNull();
        expect(mocks.getLensAccount).not.toHaveBeenCalled();
    });

    test('recovers the Lens session after the Firefly session is ready', async () => {
        const record = { profile_id: 'lens-profile' };
        const session = { profileId: 'lens-profile' };
        mocks.fireflySessionHolder.session = {};
        mocks.getLensAccount.mockResolvedValue([record]);
        mocks.buildSession.mockReturnValue(session);

        await expect(fetchFireflyLensSession()).resolves.toBe(session);
        expect(mocks.buildSession).toHaveBeenCalledWith(record);
    });
});
