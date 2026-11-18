/// @vitest-environment jsdom

import { SwapAccessPath } from '@dimensiondev/enums';
import { createStore, Provider } from 'jotai';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useEffectiveSwapWalletAddress } from '#/hooks/swap/useEffectiveSwapWalletAddress.js';
import { accessPathAtom, externalEvmAddressAtom, externalSolanaAddressAtom } from '#/store/swap/swapState.js';

const mocks = vi.hoisted(() => ({
    contextAddresses: {
        evmAddress: null as string | null,
        solanaAddress: null as string | null,
    },
}));

vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useSwapContextWalletAddresses: () => mocks.contextAddresses,
}));

const externalEvm = '0x9876543210987654321098765432109876543210';
const externalSolana = '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM';
const embeddedEvm = '0x1234567890abcdef1234567890abcdef12345678';
const embeddedSolana = '2g7WCG5ZkGYrBE8zAFNPIy3Q3fePi3HgtDg2HiFyURAB';

type HookResult = ReturnType<typeof useEffectiveSwapWalletAddress>;
let currentResult: HookResult | undefined;
let root: Root;
let testStore: ReturnType<typeof createStore>;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function Harness({ side, chainId }: { side: 'pay' | 'receive'; chainId: number | null }) {
    currentResult = useEffectiveSwapWalletAddress(side, chainId);
    return null;
}

async function renderHook(side: 'pay' | 'receive', chainId: number | null) {
    await act(async () => {
        root.render(createElement(Provider, { store: testStore }, createElement(Harness, { side, chainId })));
    });
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    testStore = createStore();
    testStore.set(accessPathAtom, SwapAccessPath.CopyTrade);
    testStore.set(externalEvmAddressAtom, null);
    testStore.set(externalSolanaAddressAtom, null);
    mocks.contextAddresses = { evmAddress: embeddedEvm, solanaAddress: embeddedSolana };
    root = createRoot(document.createElement('div'));
});

afterEach(() => {
    act(() => root.unmount());
    currentResult = undefined;
});

describe('useEffectiveSwapWalletAddress external-mode chain matching', () => {
    it('falls back to the embedded Solana wallet on a Solana chain when only an EVM external address exists', async () => {
        testStore.set(externalEvmAddressAtom, externalEvm);

        await renderHook('pay', 501);

        expect(currentResult).toBe(embeddedSolana);
    });

    it('prefers the external Solana wallet on a Solana chain even when an EVM external address exists', async () => {
        testStore.set(externalEvmAddressAtom, externalEvm);
        testStore.set(externalSolanaAddressAtom, externalSolana);

        await renderHook('pay', 501);

        expect(currentResult).toBe(externalSolana);
    });

    it('falls back to the embedded EVM wallet on an EVM chain when only a Solana external address exists', async () => {
        testStore.set(externalSolanaAddressAtom, externalSolana);

        await renderHook('receive', 1);

        expect(currentResult).toBe(embeddedEvm);
    });

    it('prefers the external EVM wallet on an EVM chain even when a Solana external address exists', async () => {
        testStore.set(externalEvmAddressAtom, externalEvm);
        testStore.set(externalSolanaAddressAtom, externalSolana);

        await renderHook('receive', 1);

        expect(currentResult).toBe(externalEvm);
    });

    it('returns null rather than a wrong-type address when no chain-matched wallet exists', async () => {
        testStore.set(externalEvmAddressAtom, externalEvm);
        mocks.contextAddresses = { evmAddress: null, solanaAddress: null };

        await renderHook('pay', 501);

        expect(currentResult).toBeNull();
    });
});
