import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    captureException: vi.fn(),
    fetchJson: vi.fn(),
    getPrivyUser: vi.fn(),
}));

vi.mock('@dimensiondev/exception-tracker', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/exception-tracker')>()),
    captureException: mocks.captureException,
}));
vi.mock('#/configs/queryClient.js', async () => {
    const { QueryClient } = await import('@tanstack/react-query');
    return { queryClient: new QueryClient() };
});
vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson: mocks.fetchJson }));
vi.mock('#/providers/firefly/endpoint/getPrivyUser.js', () => ({
    getPrivyUser: mocks.getPrivyUser,
}));

import { queryClient } from '#/configs/queryClient.js';
import { SessionExpiredError } from '#/constants/error.js';
import { cancelAndRemoveFollowingQueries } from '#/helpers/followingQueryKeys.js';
import { refreshLensSession } from '#/providers/lens/refreshLensSession.js';
import { LensSession } from '#/providers/lens/Session.js';

function createExpiredLensSession() {
    return new LensSession('0xprofile', 'old-access-token', 1, 2, 'old-refresh-token', '0xowner', 'old-id');
}

describe('refreshLensSession re-login with the Privy wallet', () => {
    beforeEach(() => {
        // the refresh token is rejected, so the refresh falls back to autoLoginWithPrivy
        mocks.fetchJson.mockResolvedValue({ data: { value: { __typename: 'ForbiddenError', reason: 'expired' } } });
    });

    afterEach(() => {
        queryClient.clear();
        vi.clearAllMocks();
    });

    it('does not report the Privy wallet query that a logout cancelled', async () => {
        // autoLoginWithPrivy -> ensureCreatedFireflyWallet -> fetchQuery(queryMyPrivyWallets) stays in flight
        mocks.getPrivyUser.mockImplementation(() => new Promise(() => {}));

        const refresh = refreshLensSession(createExpiredLensSession());
        await vi.waitFor(() => expect(mocks.getPrivyUser).toHaveBeenCalledOnce());

        // logout-all: a SessionHolder.removeSession cancels every viewer-scoped query
        await cancelAndRemoveFollowingQueries(queryClient);

        // the refresh still fails closed: the Lens session is not refreshed on missing data
        await expect(refresh).rejects.toBeInstanceOf(SessionExpiredError);
        expect(mocks.captureException).not.toHaveBeenCalled();
    });

    it('still reports a genuine re-login failure', async () => {
        const failure = new Error('privy user lookup failed');
        mocks.getPrivyUser.mockRejectedValue(failure);

        await expect(refreshLensSession(createExpiredLensSession())).rejects.toBeInstanceOf(SessionExpiredError);
        expect(mocks.captureException).toHaveBeenCalledWith(expect.anything(), failure, {
            handler: 'refreshLensSession',
            op: 'autoLoginWithPrivy',
        });
    });
});
