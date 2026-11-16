import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    captureException: vi.fn(),
    getAllConnectionsFormatted: vi.fn(),
}));

vi.mock('@dimensiondev/exception-tracker', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/exception-tracker')>()),
    captureException: mocks.captureException,
}));
vi.mock('#/configs/queryClient.js', async () => {
    const { QueryClient } = await import('@tanstack/react-query');
    return { queryClient: new QueryClient() };
});
vi.mock('#/providers/firefly/endpoint/getAllConnectionsFormatted.js', () => ({
    getAllConnectionsFormatted: mocks.getAllConnectionsFormatted,
}));

import { Source } from '@dimensiondev/enums';

import { queryClient } from '#/configs/queryClient.js';
import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import { cancelAndRemoveFollowingQueries } from '#/helpers/followingQueryKeys.js';
import { reLoginLensCurrentAccountWithPrivy } from '#/providers/lens/reLoginLensCurrentAccountWithPrivy.js';
import { LensSession } from '#/providers/lens/Session.js';
import type { Account } from '#/providers/types/Account.js';

function createLensAccount(): Account {
    return {
        profile: { ...createDummyProfile(Source.Lens), profileId: '0xprofile' },
        session: new LensSession('0xprofile', 'access-token', 1, 2, 'refresh-token', '0xowner', 'id'),
    };
}

describe('reLoginLensCurrentAccountWithPrivy', () => {
    afterEach(() => {
        queryClient.clear();
        vi.clearAllMocks();
    });

    it('does not report the connections query that a logout cancelled', async () => {
        // autoLoginWithPrivy -> ensureCreatedFireflyWallet -> fetchQuery(queryMyAllConnections) stays in flight
        mocks.getAllConnectionsFormatted.mockImplementation(() => new Promise(() => {}));

        const reLogin = reLoginLensCurrentAccountWithPrivy(createLensAccount());
        await vi.waitFor(() => expect(mocks.getAllConnectionsFormatted).toHaveBeenCalledOnce());

        await cancelAndRemoveFollowingQueries(queryClient);

        await expect(reLogin).resolves.toBeUndefined();
        expect(mocks.captureException).not.toHaveBeenCalled();
    });

    it('still reports a genuine re-login failure', async () => {
        const failure = new Error('connections failed');
        mocks.getAllConnectionsFormatted.mockRejectedValue(failure);

        await reLoginLensCurrentAccountWithPrivy(createLensAccount());
        expect(mocks.captureException).toHaveBeenCalledWith(expect.anything(), failure, {
            handler: 'reLoginLensCurrentAccountWithPrivy',
            op: 'autoLoginWithPrivy',
        });
    });
});
