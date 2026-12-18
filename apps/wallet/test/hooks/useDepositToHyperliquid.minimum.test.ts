// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FundsNotArrivedError, TransactionStatusUncertainError } from '#/constants/error.js';
import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS } from '#/constants/hyperliquid.js';
import { convertDepositUsdToTokenAmount } from '#/hooks/deposit/useDepositAmountConversion.js';
import { useDepositToHyperliquid } from '#/hooks/perps/useDepositToHyperliquid.js';
import type { SwapToken } from '#/providers/swap/types.js';

const mocks = vi.hoisted(() => ({
    clampAmountToDelivered: vi.fn(),
    enqueueError: vi.fn(),
    enqueueWarning: vi.fn(),
    invalidatePerpsQueries: vi.fn(),
    invalidateQueries: vi.fn(),
    publishPerpsMutation: vi.fn(),
    transferArbUsdc: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({
    useMutation: (options: unknown) => options,
    useQueryClient: () => ({ invalidateQueries: mocks.invalidateQueries }),
}));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }));
vi.mock('#/components/useComeback.js', () => ({ useComeback: () => vi.fn() }));
vi.mock('#/helpers/closeFireflyWallet.js', () => ({ closeFireflyWallet: vi.fn() }));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    closeSnackbar: vi.fn(),
    enqueueErrorMessage: mocks.enqueueError,
    enqueueSuccessMessage: vi.fn(),
    enqueueWarningMessage: mocks.enqueueWarning,
}));
vi.mock('#/helpers/invalidatePerpsQueries.js', () => ({ invalidatePerpsQueries: mocks.invalidatePerpsQueries }));
vi.mock('#/helpers/perpsMutation.js', () => ({ publishPerpsMutation: mocks.publishPerpsMutation }));
vi.mock('#/helpers/swap/uploadSwapTx.js', () => ({ uploadSwapTx: vi.fn() }));
vi.mock('#/helpers/transfer/clampAmountToDelivered.js', () => ({
    clampAmountToDelivered: mocks.clampAmountToDelivered,
}));
vi.mock('#/helpers/withSkipPinCodeCheck.js', () => ({
    withSkipPinCodeCheck: (callback: () => Promise<unknown>) => callback(),
}));
vi.mock('#/hooks/perps/useDepositArbitrumUsdcToHyperliquid.js', () => ({
    useDepositArbitrumUsdcToHyperliquid: () => ({ mutateAsync: mocks.transferArbUsdc }),
}));
vi.mock('#/hooks/swap/useSwapExecuteCore.js', () => ({ useSwapExecuteCore: () => ({ execute: vi.fn() }) }));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedWalletAddresses: () => ({ evmAddress: '0x1', solanaAddress: 'sol', isPrivyReady: true }),
}));
vi.mock('#/store/embeddedWallets.js', () => ({ showEmbeddedWalletUIAtom: {} }));
vi.mock('#/store/index.js', () => ({ store: { set: vi.fn() } }));

const arbitrumUsdc = { chainId: ARBITRUM_CHAIN_ID, address: ARBITRUM_USDC_ADDRESS } as SwapToken;

interface Variables {
    amount: string;
    baseline?: bigint;
}

function mount(amount: string, onProgress?: (phase: string) => void) {
    return useDepositToHyperliquid({
        depositToken: arbitrumUsdc,
        amount,
        toastId: 'toast',
        onProgress,
    }) as unknown as { mutationFn(variables?: Variables): Promise<void>; onError(error: unknown): void };
}

function deposit(amount: string, variables?: Variables) {
    return mount(amount).mutationFn(variables);
}

describe('useDepositToHyperliquid minimum', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('refuses the transfer a $5 deposit produces while USDC trades above $1', async () => {
        const amount = convertDepositUsdToTokenAmount('5', 1.00074, 6, true);

        expect(Number(amount)).toBeLessThan(5);
        await expect(deposit(amount)).rejects.toMatchObject({ name: 'BelowMinimumDepositError' });
        expect(mocks.transferArbUsdc).not.toHaveBeenCalled();
    });

    it('deposits the amount it is called with instead of the rendered one', async () => {
        await deposit('5', { amount: '7.5' });

        expect(mocks.transferArbUsdc).toHaveBeenCalledWith('7.5');
    });

    it('holds the amount it is called with against the minimum', async () => {
        await expect(deposit('5', { amount: '4.99' })).rejects.toMatchObject({ name: 'BelowMinimumDepositError' });
        expect(mocks.transferArbUsdc).not.toHaveBeenCalled();
    });

    it('sends exactly the minimum', async () => {
        await deposit('5');

        expect(mocks.transferArbUsdc).toHaveBeenCalledWith('5');
    });
});

describe('useDepositToHyperliquid composite leg B', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('given a baseline, deposits what arrived since instead of the typed amount', async () => {
        mocks.clampAmountToDelivered.mockResolvedValue('9.87');
        const onProgress = vi.fn();

        await mount('10', onProgress).mutationFn({ amount: '10', baseline: 3_000_000n });

        expect(mocks.clampAmountToDelivered).toHaveBeenCalledWith({
            walletAddress: '0x1',
            tokenAddress: ARBITRUM_USDC_ADDRESS,
            chainId: ARBITRUM_CHAIN_ID,
            decimals: 6,
            amount: '10',
            baseline: 3_000_000n,
        });
        expect(onProgress).toHaveBeenCalledWith('checking-delivery');
        expect(mocks.transferArbUsdc).toHaveBeenCalledWith('9.87');
    });

    it('refuses a delivery the bridge fee took under the minimum', async () => {
        mocks.clampAmountToDelivered.mockResolvedValue('4.9');

        await expect(deposit('5', { amount: '5', baseline: 0n })).rejects.toMatchObject({
            name: 'BelowMinimumDepositError',
        });
        expect(mocks.transferArbUsdc).not.toHaveBeenCalled();
    });

    it('without a baseline (a deposit out of the Tokens account) reads no delivery', async () => {
        await deposit('10', { amount: '10' });

        expect(mocks.clampAmountToDelivered).not.toHaveBeenCalled();
        expect(mocks.transferArbUsdc).toHaveBeenCalledWith('10');
    });

    it('does not call funds that have not arrived yet a failure: the caller says the withdrawal is late', () => {
        mount('10').onError(new FundsNotArrivedError());
        expect(mocks.enqueueError).not.toHaveBeenCalled();

        mount('10').onError(new Error('reverted'));
        expect(mocks.enqueueError).toHaveBeenCalledOnce();
    });

    it('shows a non-fatal warning and refreshes balances on an unconfirmed free-gas deposit', () => {
        mount('10').onError(new TransactionStatusUncertainError('operation was aborted due to timeout'));

        expect(mocks.enqueueWarning).toHaveBeenCalledOnce();
        expect(mocks.enqueueError).not.toHaveBeenCalled();
        expect(mocks.publishPerpsMutation).not.toHaveBeenCalled();
        expect(mocks.invalidatePerpsQueries).toHaveBeenCalledWith(expect.anything(), { includeTokenBalance: true });
        expect(mocks.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['multi-chain-token'] });
    });
});
