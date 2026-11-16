// @vitest-environment jsdom
import { WalletSource } from '@dimensiondev/enums';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const getSessionFromStorageMock = vi.hoisted(() => vi.fn());
const ensureQueryDataMock = vi.hoisted(() => vi.fn());
const profileState = vi.hoisted(() => ({ currentProfileSession: null as object | null }));

vi.mock('#/helpers/getSessionFromStorage.js', () => ({
    getSessionFromStorage: getSessionFromStorageMock,
}));

vi.mock('#/configs/queryClient.js', () => ({
    queryClient: { ensureQueryData: ensureQueryDataMock },
}));

vi.mock('#/helpers/queryMyAllConnections.js', () => ({
    queryMyAllConnections: { queryKey: ['allConnections'] },
}));

vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: { getState: () => profileState },
}));

vi.mock('#/store/useGlobalStore.js', () => ({
    useGlobalState: { getState: () => ({ updateFireflyWalletIsOpen: vi.fn() }) },
}));

vi.mock('#/store/walletPanelRequestScope.js', () => ({
    subscribeToWalletPanelDismiss: vi.fn(),
    withWalletPanelRequestScope: vi.fn(),
}));

vi.mock('#/helpers/waitForPrivyAuthorization.js', () => ({
    waitForAuthorization: vi.fn(),
}));

import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';

const SOLANA_ADDRESS = '11111111111111111111111111111111';

function mountWalletIframe() {
    const iframe = document.createElement('iframe');
    iframe.id = FIREFLY_WALLET_IFRAME_ID;
    document.body.appendChild(iframe);
}

function setConnections(connected: Array<{ source: WalletSource; platform: string; address: string }>) {
    ensureQueryDataMock.mockResolvedValue({ connected });
}

// The adapter and provider are module singletons whose readiness polling starts at
// import, so every test imports a fresh copy after faking timers.
async function loadAdapter() {
    vi.resetModules();
    return import('#/connectors/PrivySolanaWalletAdapter.js');
}

async function getConnectError(connect: () => Promise<unknown>) {
    try {
        await connect();
    } catch (error) {
        return error as Error & { error?: Error };
    }
    throw new Error('expected connect() to throw');
}

describe('PrivySolanaWalletAdapter', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.clearAllMocks();
        document.body.innerHTML = '';
        getSessionFromStorageMock.mockReturnValue({});
        profileState.currentProfileSession = {};
        setConnections([{ source: WalletSource.Privy, platform: 'solana', address: SOLANA_ADDRESS }]);
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('connects when the wallet iframe mounts after load, before the next detection tick', async () => {
        // FireflyWallet imports the adapter (starting detection) before it renders the
        // iframe, then reconnects in the effect of the same commit that mounts it.
        const { privySolanaProvider, privySolanaWalletAdapter } = await loadAdapter();
        expect(privySolanaWalletAdapter.readyState).toBe('NotDetected');

        mountWalletIframe();

        await expect(privySolanaProvider.connect()).resolves.toBe(SOLANA_ADDRESS);
        expect(privySolanaWalletAdapter.readyState).toBe('Installed');
    });

    it('keeps polling for readiness long after page load', async () => {
        const { privySolanaWalletAdapter } = await loadAdapter();

        await vi.advanceTimersByTimeAsync(60_000);
        expect(privySolanaWalletAdapter.readyState).toBe('NotDetected');

        mountWalletIframe();
        await vi.advanceTimersByTimeAsync(1_000);

        expect(privySolanaWalletAdapter.readyState).toBe('Installed');
    });

    it('stays not ready without a Firefly session', async () => {
        getSessionFromStorageMock.mockReturnValue(null);
        const { privySolanaProvider } = await loadAdapter();
        mountWalletIframe();

        const error = await getConnectError(() => privySolanaProvider.connect());

        expect(error.message).toBe('Failed to connect to Privy Solana Wallet');
        expect(error.error?.name).toBe('WalletNotReadyError');
    });

    it('fails with WalletAccountError when there is no Privy Solana connection', async () => {
        setConnections([{ source: WalletSource.Privy, platform: 'eth', address: '0x1' }]);
        const { privySolanaProvider } = await loadAdapter();
        mountWalletIframe();

        const error = await getConnectError(() => privySolanaProvider.connect());

        expect(error.error?.name).toBe('WalletAccountError');
    });

    it('fails with WalletAccountError while the profile store has no session', async () => {
        profileState.currentProfileSession = null;
        const { privySolanaProvider } = await loadAdapter();
        mountWalletIframe();

        const error = await getConnectError(() => privySolanaProvider.connect());

        expect(error.error?.name).toBe('WalletAccountError');
        expect(ensureQueryDataMock).not.toHaveBeenCalled();
    });

    it('fails with WalletPublicKeyError for an invalid address', async () => {
        setConnections([{ source: WalletSource.Privy, platform: 'solana', address: 'not-a-key' }]);
        const { privySolanaProvider } = await loadAdapter();
        mountWalletIframe();

        const error = await getConnectError(() => privySolanaProvider.connect());

        expect(error.error?.name).toBe('WalletPublicKeyError');
    });
});
