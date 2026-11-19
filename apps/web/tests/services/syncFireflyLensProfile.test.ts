import { FireflyApiError } from '@dimensiondev/utils/error';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    updateLensAccountName: vi.fn(),
    refreshCurrentAccount: vi.fn(),
    captureException: vi.fn(),
}));

vi.mock('@dimensiondev/exception-tracker', () => ({
    captureException: mocks.captureException,
    ExceptionId: { RUNTIME_ERROR: 'RUNTIME_ERROR' },
}));
vi.mock('#/providers/firefly/lens-account/updateLensAccountName.js', () => ({
    updateLensAccountName: mocks.updateLensAccountName,
}));
vi.mock('#/store/useProfileStore/useFireflyLensProfileStore.js', () => ({
    useFireflyLensProfileStore: {
        getState: () => ({ refreshCurrentAccount: mocks.refreshCurrentAccount }),
    },
}));

import { FetchError } from '#/constants/error.js';
import { syncFireflyLensProfile } from '#/services/syncFireflyLensProfile.js';

function flush() {
    return new Promise((resolve) => setTimeout(resolve, 0));
}

function createBackendError(message: string) {
    const text = JSON.stringify({ code: 2670, error: [message] });
    return new FetchError(
        `[fetch] failed\n${text}`,
        'https://api/v2/lens_account/updateName',
        400,
        'Bad Request',
        text,
    );
}

describe('syncFireflyLensProfile', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.updateLensAccountName.mockResolvedValue({});
        mocks.refreshCurrentAccount.mockResolvedValue(undefined);
    });

    it('returns before the Lens update settles', () => {
        mocks.updateLensAccountName.mockReturnValue(new Promise(() => {}));

        expect(syncFireflyLensProfile({ displayName: 'alice' })).toBeUndefined();
        expect(mocks.updateLensAccountName).toHaveBeenCalledWith({ name: 'alice', avatar: undefined });
    });

    it('updates the Lens metadata and refreshes the stored profile', async () => {
        syncFireflyLensProfile({ displayName: 'alice', avatar: 'https://cdn/a.png' });
        await flush();

        expect(mocks.updateLensAccountName).toHaveBeenCalledWith({ name: 'alice', avatar: 'https://cdn/a.png' });
        expect(mocks.refreshCurrentAccount).toHaveBeenCalledWith(false);
        expect(mocks.captureException).not.toHaveBeenCalled();
    });

    it.each([
        ['an HTTP error', createBackendError('Missing lens account')],
        ['a Firefly envelope error', new FireflyApiError('Missing lens account', 2670)],
    ])('ignores a missing Lens account reported as %s', async (_, error) => {
        mocks.updateLensAccountName.mockRejectedValue(error);

        syncFireflyLensProfile({ displayName: 'alice' });
        await flush();

        expect(mocks.refreshCurrentAccount).not.toHaveBeenCalled();
        expect(mocks.captureException).not.toHaveBeenCalled();
    });

    it('reports any other failure without throwing', async () => {
        const error = createBackendError('No evm wallet');
        mocks.updateLensAccountName.mockRejectedValue(error);

        syncFireflyLensProfile({ displayName: 'alice' });
        await flush();

        expect(mocks.refreshCurrentAccount).not.toHaveBeenCalled();
        expect(mocks.captureException).toHaveBeenCalledWith('RUNTIME_ERROR', error, {
            handler: 'syncFireflyLensProfile',
        });
    });
});
