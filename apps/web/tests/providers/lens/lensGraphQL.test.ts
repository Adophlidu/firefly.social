import { afterEach, describe, expect, it, vi } from 'vitest';

import { refreshLensAccessToken } from '#/providers/lens/lensGraphQL.js';

const mocks = vi.hoisted(() => ({
    retryOnAutoRefreshError: vi.fn(),
}));

vi.mock('#/providers/lens/createLensSessionClient.js', () => ({
    retryOnAutoRefreshError: mocks.retryOnAutoRefreshError,
}));

afterEach(() => {
    vi.clearAllMocks();
});

describe('refreshLensAccessToken', () => {
    it('shares one in-flight refresh between concurrent callers', async () => {
        let resolveRefresh: (value: { accessToken: string }) => void = () => {};
        mocks.retryOnAutoRefreshError.mockReturnValue(
            new Promise((resolve) => {
                resolveRefresh = resolve;
            }),
        );

        const first = refreshLensAccessToken();
        const second = refreshLensAccessToken();
        // The refresh starts after the lazy import resolves.
        await vi.waitFor(() => expect(mocks.retryOnAutoRefreshError).toHaveBeenCalled());
        resolveRefresh({ accessToken: 'fresh' });

        await expect(Promise.all([first, second])).resolves.toEqual([
            { accessToken: 'fresh' },
            { accessToken: 'fresh' },
        ]);
        expect(mocks.retryOnAutoRefreshError).toHaveBeenCalledTimes(1);
    });

    it('starts a new refresh once the previous one settled', async () => {
        mocks.retryOnAutoRefreshError.mockResolvedValueOnce({ accessToken: 'a' }).mockResolvedValueOnce(null);

        await expect(refreshLensAccessToken()).resolves.toEqual({ accessToken: 'a' });
        await expect(refreshLensAccessToken()).resolves.toBeNull();
        expect(mocks.retryOnAutoRefreshError).toHaveBeenCalledTimes(2);
    });
});
