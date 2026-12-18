// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FundsNotArrivedError, TransactionStatusUncertainError } from '#/constants/error.js';
import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS } from '#/constants/hyperliquid.js';
import { useAddFunds } from '#/hooks/bet/useAddFunds.js';
import { pusdTokenFallback } from '#/hooks/bet/useTokenDetail.js';
import type { SwapToken } from '#/providers/swap/types.js';

const mocks = vi.hoisted(() => ({
    enqueueError: vi.fn(),
    enqueueWarning: vi.fn(),
    invalidateQueries: vi.fn(),
    refetchQueries: vi.fn(),
    addFundsWithPolUsdc: vi.fn(),
    addFundsWithSwap: vi.fn(),
    clampAmountToDelivered: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({
    useMutation: (options: unknown) => options,
    useQueryClient: () => ({ invalidateQueries: mocks.invalidateQueries, refetchQueries: mocks.refetchQueries }),
}));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    closeSnackbar: vi.fn(),
    enqueueErrorMessage: mocks.enqueueError,
    enqueueSuccessMessage: vi.fn(),
    enqueueWarningMessage: mocks.enqueueWarning,
}));
vi.mock('#/helpers/swap/uploadSwapTx.js', () => ({ uploadSwapTx: vi.fn() }));
vi.mock('#/helpers/transfer/clampAmountToDelivered.js', () => ({
    clampAmountToDelivered: mocks.clampAmountToDelivered,
}));
vi.mock('#/helpers/withSkipPinCodeCheck.js', () => ({
    withSkipPinCodeCheck: (callback: () => Promise<unknown>) => callback(),
}));
vi.mock('#/hooks/bet/useAddFundsWithPolUsdc.js', () => ({
    useAddFundsWithPolUsdc: () => [{}, mocks.addFundsWithPolUsdc],
}));
vi.mock('#/hooks/swap/useSwapExecuteCore.js', () => ({
    useSwapExecuteCore: () => ({ execute: mocks.addFundsWithSwap }),
}));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedWalletAddresses: () => ({ evmAddress: '0x1', solanaAddress: 'sol', isPrivyReady: true }),
}));
vi.mock('#/store/embeddedWallets.js', () => ({ showEmbeddedWalletUIAtom: {} }));
vi.mock('#/store/index.js', () => ({ store: { set: vi.fn() } }));

const PROXY = '0x00000000000000000000000000000000000000bb';
const arbitrumUsdc = { chainId: ARBITRUM_CHAIN_ID, address: ARBITRUM_USDC_ADDRESS, decimals: 6 } as SwapToken;

interface Mutation {
    mutationFn(variables?: Variables): Promise<{ proxyAddress: string; spentAmount: string }>;
    onError(error: unknown): void;
}

interface Variables {
    amount: string;
    baseline?: bigint;
}

function addFunds(depositToken: SwapToken, variables?: Variables, options?: { onProgress?: (phase: string) => void }) {
    const mutation = useAddFunds({
        depositToken,
        polymarketAddress: PROXY,
        amount: '10',
        toastId: 'toast',
        ...options,
    }) as unknown as Mutation;
    return mutation.mutationFn(variables);
}

describe('useAddFunds amount', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('deposits the rendered amount when called without one', async () => {
        await addFunds(pusdTokenFallback);
        await addFunds(arbitrumUsdc);

        expect(mocks.addFundsWithPolUsdc).toHaveBeenCalledWith('10');
        expect(mocks.addFundsWithSwap).toHaveBeenCalledWith({ fromAmount: '10' });
    });

    it('sends the amount it is called with straight to the proxy for pUSD', async () => {
        await expect(addFunds(pusdTokenFallback, { amount: '7.5' })).resolves.toEqual({
            proxyAddress: PROXY,
            spentAmount: '7.5',
        });

        expect(mocks.addFundsWithPolUsdc).toHaveBeenCalledWith('7.5');
        expect(mocks.addFundsWithSwap).not.toHaveBeenCalled();
    });

    it('swaps the amount it is called with for any other token', async () => {
        await addFunds(arbitrumUsdc, { amount: '7.5' });

        expect(mocks.addFundsWithSwap).toHaveBeenCalledWith({ fromAmount: '7.5' });
        expect(mocks.addFundsWithPolUsdc).not.toHaveBeenCalled();
    });
});

describe('useAddFunds composite leg B', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('swaps what leg A delivered, not the typed amount the bridge fee ate into', async () => {
        mocks.clampAmountToDelivered.mockResolvedValue('9.87');
        const onProgress = vi.fn();

        await addFunds(arbitrumUsdc, { amount: '10', baseline: 3_000_000n }, { onProgress });

        expect(mocks.clampAmountToDelivered).toHaveBeenCalledWith({
            walletAddress: '0x1',
            tokenAddress: ARBITRUM_USDC_ADDRESS,
            chainId: ARBITRUM_CHAIN_ID,
            decimals: 6,
            amount: '10',
            baseline: 3_000_000n,
        });
        expect(onProgress).toHaveBeenCalledWith('checking-delivery');
        expect(mocks.addFundsWithSwap).toHaveBeenCalledWith({ fromAmount: '9.87' });
        // What the balance is credited with optimistically is what was spent, not what was typed.
        await expect(addFunds(arbitrumUsdc, { amount: '10', baseline: 3_000_000n })).resolves.toMatchObject({
            spentAmount: '9.87',
        });
    });

    it('sends nothing when the delivery cannot be confirmed', async () => {
        const error = new Error('Funds not arrived');
        mocks.clampAmountToDelivered.mockRejectedValue(error);

        await expect(addFunds(arbitrumUsdc, { amount: '10', baseline: 0n })).rejects.toBe(error);
        expect(mocks.addFundsWithSwap).not.toHaveBeenCalled();
        expect(mocks.addFundsWithPolUsdc).not.toHaveBeenCalled();
    });

    it('leaves a deposit without a baseline (out of the Tokens account) alone', async () => {
        await addFunds(arbitrumUsdc, { amount: '10' });

        expect(mocks.clampAmountToDelivered).not.toHaveBeenCalled();
        expect(mocks.addFundsWithSwap).toHaveBeenCalledWith({ fromAmount: '10' });
    });
});

describe('useAddFunds failure', () => {
    function fail(error: unknown) {
        const mutation = useAddFunds({
            depositToken: arbitrumUsdc,
            polymarketAddress: PROXY,
            amount: '10',
            toastId: 'toast',
        }) as unknown as Mutation;
        mutation.onError(error);
    }

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('reports its own failure', () => {
        fail(new Error('swap failed'));

        expect(mocks.enqueueError).toHaveBeenCalledOnce();
    });

    it('does not call funds that have not arrived yet a failure: the caller says the withdrawal is late', () => {
        fail(new FundsNotArrivedError());

        expect(mocks.enqueueError).not.toHaveBeenCalled();
    });

    it('shows a non-fatal warning and refreshes balances on an unconfirmed deposit', () => {
        fail(new TransactionStatusUncertainError('operation was aborted due to timeout'));

        expect(mocks.enqueueWarning).toHaveBeenCalledOnce();
        expect(mocks.enqueueError).not.toHaveBeenCalled();
        expect(mocks.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['multi-chain-token'] });
        expect(mocks.refetchQueries).toHaveBeenCalledWith({ queryKey: ['polymarket-balance'] });
    });
});
