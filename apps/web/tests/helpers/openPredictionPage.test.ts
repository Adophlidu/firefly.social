import { beforeEach, describe, expect, it, vi } from 'vitest';

import { openPredictionPage } from '#/helpers/openPredictionPage.js';

const mocks = vi.hoisted(() => ({
    session: null as object | null,
    isAuthorized: true,
    request: vi.fn(),
    openLoginModalWithGuard: vi.fn(),
    savePendingPrediction: vi.fn(),
    updateFireflyWalletIsOpen: vi.fn(),
}));

vi.mock('@dimensiondev/iframe-bridge', () => ({
    IframeBridgeMethod: { FIREFLY_WALLET_NAVIGATE: 'navigate' },
    iframeBridgeProvider: { request: mocks.request },
}));
vi.mock('#/constants/fireflyWallet.js', () => ({ FIREFLY_WALLET_IFRAME_ID: 'wallet' }));
vi.mock('#/controllers/openLoginModal.js', () => ({ openLoginModalWithGuard: mocks.openLoginModalWithGuard }));
vi.mock('#/helpers/pendingPrediction.js', () => ({ savePendingPrediction: mocks.savePendingPrediction }));
vi.mock('#/helpers/waitForPrivyAuthorization.js', () => ({ waitForAuthorization: vi.fn() }));
vi.mock('#/store/useFireflyWalletStore.js', () => ({
    useFireflyWalletStore: { getState: () => ({ isAuthorized: mocks.isAuthorized }) },
}));
vi.mock('#/store/useGlobalStore.js', () => ({
    useGlobalState: { getState: () => ({ updateFireflyWalletIsOpen: mocks.updateFireflyWalletIsOpen }) },
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: { getState: () => ({ currentProfileSession: mocks.session }) },
}));

describe('openPredictionPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.session = null;
    });

    it('remembers the Buy and asks to sign in when signed out', async () => {
        await openPredictionPage('fed-cut', { outcome: 1 });

        expect(mocks.savePendingPrediction).toHaveBeenCalledExactlyOnceWith('fed-cut', { outcome: 1 });
        expect(mocks.openLoginModalWithGuard).toHaveBeenCalledOnce();
        expect(mocks.request).not.toHaveBeenCalled();
    });

    it('opens the form directly when signed in, and remembers nothing', async () => {
        mocks.session = {};
        await openPredictionPage('fed-cut', { outcome: 1 });

        expect(mocks.savePendingPrediction).not.toHaveBeenCalled();
        expect(mocks.openLoginModalWithGuard).not.toHaveBeenCalled();
        expect(mocks.request).toHaveBeenCalledOnce();
        expect(mocks.request.mock.calls[0][1].path).toContain('/bet/event/fed-cut');
        expect(mocks.updateFireflyWalletIsOpen).toHaveBeenCalledWith(true);
    });
});
