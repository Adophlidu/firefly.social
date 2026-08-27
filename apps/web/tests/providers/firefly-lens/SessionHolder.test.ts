import { SessionType } from '@dimensiondev/enums';
import { beforeEach, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    createFireflyLensSessionClient: vi.fn(),
    ensureLensResult: vi.fn(async (result) => result),
    resetSessionClient: vi.fn(),
    resumeLensSession: vi.fn(),
    setClient: vi.fn(),
    setSessionClient: vi.fn(),
}));

vi.mock('#/helpers/followingQueryKeys.js', () => ({ cancelAndRemoveFollowingQueries: vi.fn() }));
vi.mock('#/providers/firefly-lens/createSessionClient.js', () => ({
    createFireflyLensSessionClient: mocks.createFireflyLensSessionClient,
}));
vi.mock('#/providers/firefly-lens/LensClientHolder.js', () => ({
    fireflyLensClientHolder: { setClient: mocks.setClient },
}));
vi.mock('#/providers/firefly-lens/LensSessionClientHolder.js', () => ({
    fireflyLensSessionClientHolder: {
        resetSessionClient: mocks.resetSessionClient,
        setSessionClient: mocks.setSessionClient,
    },
}));
vi.mock('#/providers/lens/createLensPublicClient.js', () => ({ createLensPublicClient: vi.fn(() => 'public-client') }));
vi.mock('#/providers/lens/ensureLensResult.js', () => ({ ensureLensResult: mocks.ensureLensResult }));
vi.mock('#/store/useProfileStore/useFireflyLensProfileStore.js', () => ({
    useFireflyLensProfileStore: { getState: () => ({ currentProfileSession: null }) },
}));

import { SessionTransitionSupersededError } from '#/providers/base/SessionHolder.js';
import type { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import { fireflyLensSessionHolder } from '#/providers/firefly-lens/SessionHolder.js';

function createSession(profileId: string): FireflyLensSession {
    return {
        createdAt: 0,
        expiresAt: Number.POSITIVE_INFINITY,
        parent: null,
        profileId,
        refreshToken: `refresh-${profileId}`,
        serialize: vi.fn(() => profileId),
        token: `token-${profileId}`,
        type: SessionType.FireflyLens,
    } as unknown as FireflyLensSession;
}

beforeEach(() => {
    fireflyLensSessionHolder.removeSession();
    vi.clearAllMocks();
    mocks.createFireflyLensSessionClient.mockReturnValue({ resumeSession: mocks.resumeLensSession });
});

test('does not republish a delayed authenticated client after logout', async () => {
    let releaseSessionClient!: (value: object) => void;
    mocks.resumeLensSession.mockReturnValue(
        new Promise((resolve) => {
            releaseSessionClient = resolve;
        }),
    );

    const resume = fireflyLensSessionHolder.resumeSession(createSession('firefly-lens-a'));
    await vi.waitFor(() => expect(mocks.resumeLensSession).toHaveBeenCalledOnce());
    fireflyLensSessionHolder.removeSession();
    releaseSessionClient({ authenticated: true });

    await expect(resume).rejects.toBeInstanceOf(SessionTransitionSupersededError);
    expect(mocks.setSessionClient).not.toHaveBeenCalled();
    expect(mocks.resetSessionClient).toHaveBeenCalledOnce();
});
