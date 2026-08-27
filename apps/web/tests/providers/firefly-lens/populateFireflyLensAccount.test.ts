import { SessionType, Source } from '@dimensiondev/enums';
import { beforeEach, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    addAccount: vi.fn(),
    fireflyLensSessionHolder: {
        resumeSession: vi.fn(),
        transitionGeneration: 0,
    },
    fireflySessionHolder: { session: { profileId: 'firefly-a' } as { profileId: string } | null },
    getLensProfileById: vi.fn(),
}));

vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: mocks.fireflySessionHolder }));
vi.mock('#/providers/firefly-lens/SessionHolder.js', () => ({
    fireflyLensSessionHolder: mocks.fireflyLensSessionHolder,
}));
vi.mock('#/providers/lens/getLensProfileById.js', () => ({ getLensProfileById: mocks.getLensProfileById }));
vi.mock('#/store/useProfileStore/useFireflyLensProfileStore.js', () => ({
    useFireflyLensProfileStore: { getState: () => ({ addAccount: mocks.addAccount }) },
}));

import { SessionTransitionSupersededError } from '#/providers/base/SessionHolder.js';
import type { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import { populateFireflyLensAccount } from '#/providers/firefly-lens/populateFireflyLensAccount.js';

const session = {
    createdAt: 0,
    expiresAt: Number.POSITIVE_INFINITY,
    parent: null,
    profileId: 'firefly-lens-a',
    refreshToken: 'refresh',
    serialize: vi.fn(),
    token: 'token',
    type: SessionType.FireflyLens,
} as unknown as FireflyLensSession;

beforeEach(() => {
    vi.clearAllMocks();
    mocks.fireflyLensSessionHolder.transitionGeneration = 0;
    mocks.fireflySessionHolder.session = { profileId: 'firefly-a' };
    mocks.fireflyLensSessionHolder.resumeSession.mockImplementation(async () => {
        mocks.fireflyLensSessionHolder.transitionGeneration += 1;
    });
});

test('does not add or resume a session recovered after its parent logs out', async () => {
    let releaseProfile!: (profile: object) => void;
    mocks.getLensProfileById.mockReturnValue(
        new Promise((resolve) => {
            releaseProfile = resolve;
        }),
    );

    const populate = populateFireflyLensAccount(session);
    await vi.waitFor(() => expect(mocks.getLensProfileById).toHaveBeenCalledOnce());
    mocks.fireflySessionHolder.session = null;
    mocks.fireflyLensSessionHolder.transitionGeneration += 1;
    releaseProfile({
        displayName: 'Firefly',
        handle: 'ff-a',
        pfp: '',
        profileId: session.profileId,
        profileSource: Source.Lens,
        source: Source.Lens,
    });

    await expect(populate).rejects.toBeInstanceOf(SessionTransitionSupersededError);
    expect(mocks.fireflyLensSessionHolder.resumeSession).not.toHaveBeenCalled();
    expect(mocks.addAccount).not.toHaveBeenCalled();
});
