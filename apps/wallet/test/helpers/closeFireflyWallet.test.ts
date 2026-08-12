import { beforeEach, describe, expect, it, vi } from 'vitest';

import { closeFireflyWallet } from '#/helpers/closeFireflyWallet.js';

const mocks = vi.hoisted(() => ({
    isRunningInIframe: vi.fn(),
    request: vi.fn(),
}));

vi.mock('@dimensiondev/iframe-bridge', () => ({
    IframeBridgeMethod: { FIREFLY_WALLET_CLOSE: 'firefly_wallet_close' },
    iframeBridgeProvider: { request: mocks.request },
}));

vi.mock('@dimensiondev/utils/isRunningInIframe', () => ({
    isRunningInIframe: mocks.isRunningInIframe,
}));

describe('closeFireflyWallet', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('requests the host to close an embedded wallet', async () => {
        mocks.isRunningInIframe.mockReturnValue(true);

        await expect(closeFireflyWallet()).resolves.toBe(true);
        expect(mocks.request).toHaveBeenCalledWith('firefly_wallet_close', {});
    });

    it('keeps standalone wallet feedback local', async () => {
        mocks.isRunningInIframe.mockReturnValue(false);

        await expect(closeFireflyWallet()).resolves.toBe(false);
        expect(mocks.request).not.toHaveBeenCalled();
    });
});
