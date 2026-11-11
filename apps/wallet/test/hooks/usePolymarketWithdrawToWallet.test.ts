// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
    type PolymarketWithdrawTarget,
    usePolymarketWithdrawToWallet,
} from '#/hooks/transfer/usePolymarketWithdrawToWallet.js';

const mocks = vi.hoisted(() => ({
    comeback: vi.fn(),
    closeSnackbar: vi.fn(),
    enqueueError: vi.fn(),
    enqueueLoading: vi.fn(),
    enqueueSuccess: vi.fn(),
    optimisticSubtract: vi.fn(),
    polymarketWithdraw: vi.fn(),
    polymarketWithdrawUpload: vi.fn(),
    signMessage: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({
    useMutation: (options: unknown) => options,
    useQueryClient: () => ({ refetchQueries: vi.fn(), invalidateQueries: vi.fn() }),
}));
vi.mock('wagmi', () => ({
    useConnectors: () => [],
    useSignMessage: () => ({ mutateAsync: mocks.signMessage }),
}));
vi.mock('#/components/useComeback.js', () => ({ useComeback: () => mocks.comeback }));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    closeSnackbar: mocks.closeSnackbar,
    enqueueErrorMessage: mocks.enqueueError,
    enqueueLoadingMessage: mocks.enqueueLoading,
    enqueueSuccessMessage: mocks.enqueueSuccess,
}));
vi.mock('#/helpers/polymarketBalanceCache.js', () => ({ optimisticSubtractBalance: mocks.optimisticSubtract }));
vi.mock('#/helpers/resolveEvmConnector.js', () => ({ switchEvmConnectorChain: vi.fn() }));
vi.mock('#/helpers/waitForPolymarketWithdraw.js', () => ({ waitForPolymarketWithdraw: vi.fn(async () => true) }));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedWalletAddresses: () => ({ evmAddress: '0x1', solanaAddress: 'sol' }),
}));
vi.mock('#/queries/firefly/getPolymarketProfileListQueryOptions.js', () => ({
    getPolymarketProfileListQueryOptions: () => ({ queryKey: ['profile'] }),
}));
vi.mock('#/queries/polymarket/getPolymarketUserValueQueryOptions.js', () => ({
    getPolymarketUserValueQueryOptions: () => ({ queryKey: ['value'] }),
}));
vi.mock('#/store/embeddedWallets.js', () => ({ showEmbeddedWalletUIAtom: {} }));
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({
        polymarketWithdraw: mocks.polymarketWithdraw,
        polymarketWithdrawUpload: mocks.polymarketWithdrawUpload,
    }),
}));
vi.mock('#/store/index.js', () => ({ store: { set: vi.fn() } }));

const PROXY = '0x00000000000000000000000000000000000000bb';
const TARGET: PolymarketWithdrawTarget = { id: '0xtoken', chainId: 137, symbol: 'USDC.e', decimals: 6 };

interface Variables {
    amount: string;
}

function withdraw(options?: { settledByCaller?: boolean; onProgress?: (phase: string) => void }) {
    return usePolymarketWithdrawToWallet({
        targetToken: TARGET,
        proxyAddress: PROXY,
        amount: '10',
        toastId: 'toast',
        ...options,
    }) as unknown as {
        mutationFn(variables?: Variables): Promise<{ hash: string }>;
        onSuccess(data: unknown, variables?: Variables): Promise<void>;
    };
}

describe('usePolymarketWithdrawToWallet', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.signMessage.mockResolvedValue('0xsignature');
        mocks.polymarketWithdraw.mockResolvedValue({ hash: '0xhash', isDepositAddress: false });
    });

    it('withdraws the rendered amount when called without one', async () => {
        await withdraw().mutationFn();

        expect(mocks.polymarketWithdraw).toHaveBeenCalledWith(
            '10000000',
            TARGET.id,
            TARGET.chainId,
            'polymarket withdraw',
            '0xsignature',
        );
        expect(mocks.polymarketWithdrawUpload).toHaveBeenCalledWith(PROXY, '0x1', '10000000', '0xhash');
    });

    it('withdraws and records the amount it is called with', async () => {
        const mutation = withdraw();
        await mutation.mutationFn({ amount: '7.5' });
        await mutation.onSuccess(undefined, { amount: '7.5' });

        expect(mocks.polymarketWithdraw.mock.calls[0]?.[0]).toBe('7500000');
        expect(mocks.polymarketWithdrawUpload.mock.calls[0]?.[2]).toBe('7500000');
        expect(mocks.optimisticSubtract).toHaveBeenCalledWith(expect.anything(), PROXY, '7.5');
    });

    it('toasts and comes back on its own page', async () => {
        const mutation = withdraw();
        await mutation.mutationFn();
        await mutation.onSuccess(undefined);

        expect(mocks.enqueueLoading).toHaveBeenCalledOnce();
        expect(mocks.closeSnackbar).toHaveBeenCalledWith('toast');
        expect(mocks.enqueueSuccess).toHaveBeenCalledOnce();
        expect(mocks.comeback).toHaveBeenCalledOnce();
    });

    it('leaves the toasts and the landing to a caller that settles the withdraw, and still reports its phases', async () => {
        const onProgress = vi.fn();
        const mutation = withdraw({ settledByCaller: true, onProgress });
        await mutation.mutationFn({ amount: '10' });
        await mutation.onSuccess(undefined, { amount: '10' });

        expect(mocks.enqueueLoading).not.toHaveBeenCalled();
        expect(mocks.closeSnackbar).not.toHaveBeenCalled();
        expect(mocks.enqueueSuccess).not.toHaveBeenCalled();
        expect(mocks.comeback).not.toHaveBeenCalled();
        expect(onProgress.mock.calls.map(([phase]) => phase)).toEqual([
            'signing',
            'submitting',
            'bridging',
            'settling',
        ]);
        // The balances are refreshed whoever settles.
        expect(mocks.optimisticSubtract).toHaveBeenCalledOnce();
    });
});
