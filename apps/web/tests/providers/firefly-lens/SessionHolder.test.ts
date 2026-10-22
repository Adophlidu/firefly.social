import { SessionType } from '@dimensiondev/enums';
import { beforeEach, expect, test, vi } from 'vitest';

import { createLensLikeSession } from '@tests/fixtures/lensAccount.js';

const mocks = vi.hoisted(() => ({
    cancelAndRemoveFollowingQueries: vi.fn(),
}));

vi.mock('#/helpers/followingQueryKeys.js', () => ({
    cancelAndRemoveFollowingQueries: mocks.cancelAndRemoveFollowingQueries,
}));
vi.mock('#/store/useProfileStore/useFireflyLensProfileStore.js', () => ({
    useFireflyLensProfileStore: { getState: () => ({ currentProfileSession: null }) },
}));

import { SessionTransitionSupersededError } from '#/providers/base/SessionHolder.js';
import type { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import { fireflyLensSessionHolder } from '#/providers/firefly-lens/SessionHolder.js';

function createSession(profileId: string): FireflyLensSession {
    return createLensLikeSession<FireflyLensSession>(profileId, SessionType.FireflyLens);
}

beforeEach(() => {
    fireflyLensSessionHolder.removeSession();
    vi.clearAllMocks();
});

test('resumes the direct Firefly Lens session and clears it on logout', async () => {
    const session = createSession('firefly-lens-a');

    await fireflyLensSessionHolder.resumeSession(session);

    expect(fireflyLensSessionHolder.session).toBe(session);
    fireflyLensSessionHolder.removeSession();
    expect(fireflyLensSessionHolder.session).toBeNull();
});

test('does not publish a superseded Firefly Lens session', async () => {
    const firstSession = createSession('firefly-lens-a');
    await fireflyLensSessionHolder.resumeSession(firstSession);
    const transition = Promise.withResolvers<void>();
    mocks.cancelAndRemoveFollowingQueries.mockReturnValueOnce(transition.promise);

    const resume = fireflyLensSessionHolder.resumeSession(createSession('firefly-lens-b'));
    await vi.waitFor(() => expect(mocks.cancelAndRemoveFollowingQueries).toHaveBeenCalledOnce());
    fireflyLensSessionHolder.removeSession();
    transition.resolve();

    await expect(resume).rejects.toBeInstanceOf(SessionTransitionSupersededError);
});
