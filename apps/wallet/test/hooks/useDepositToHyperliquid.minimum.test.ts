// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS } from '#/constants/hyperliquid.js';
import { convertDepositUsdToTokenAmount } from '#/hooks/deposit/useDepositAmountConversion.js';
import { useDepositToHyperliquid } from '#/hooks/perps/useDepositToHyperliquid.js';
import type { SwapToken } from '#/providers/swap/types.js';

const mocks = vi.hoisted(() => ({ transferArbUsdc: vi.fn() }));

vi.mock('@tanstack/react-query', () => ({
    useMutation: (options: unknown) => options,
    useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }));
vi.mock('#/components/useComeback.js', () => ({ useComeback: () => vi.fn() }));
vi.mock('#/helpers/closeFireflyWallet.js', () => ({ closeFireflyWallet: vi.fn() }));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    closeSnackbar: vi.fn(),
    enqueueErrorMessage: vi.fn(),
    enqueueSuccessMessage: vi.fn(),
}));
vi.mock('#/helpers/invalidatePerpsQueries.js', () => ({ invalidatePerpsQueries: vi.fn() }));
vi.mock('#/helpers/perpsMutation.js', () => ({ publishPerpsMutation: vi.fn() }));
vi.mock('#/helpers/swap/uploadSwapTx.js', () => ({ uploadSwapTx: vi.fn() }));
vi.mock('#/helpers/transfer/clampAmountToDelivered.js', () => ({ clampAmountToDelivered: vi.fn() }));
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

function deposit(amount: string) {
    const mutation = useDepositToHyperliquid({ depositToken: arbitrumUsdc, amount, toastId: 'toast' }) as unknown as {
        mutationFn(): Promise<void>;
    };
    return mutation.mutationFn();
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

    it('sends exactly the minimum', async () => {
        await deposit('5');

        expect(mocks.transferArbUsdc).toHaveBeenCalledWith('5');
    });
});
