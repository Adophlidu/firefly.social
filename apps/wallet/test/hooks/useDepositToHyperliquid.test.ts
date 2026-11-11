// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useDepositToHyperliquid } from '#/hooks/perps/useDepositToHyperliquid.js';

const mocks = vi.hoisted(() => ({
    close: vi.fn(),
    comeback: vi.fn(),
    enqueueSuccess: vi.fn(),
    inIframe: { value: true },
    markDeposited: vi.fn(),
    publish: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({
    useMutation: (options: unknown) => options,
    useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }));
vi.mock('@dimensiondev/utils/isRunningInIframe', () => ({ isRunningInIframe: () => mocks.inIframe.value }));
vi.mock('#/components/useComeback.js', () => ({ useComeback: () => mocks.comeback }));
vi.mock('#/helpers/closeFireflyWallet.js', () => ({ closeFireflyWallet: mocks.close }));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    closeSnackbar: vi.fn(),
    enqueueErrorMessage: vi.fn(),
    enqueueSuccessMessage: mocks.enqueueSuccess,
}));
vi.mock('#/helpers/invalidatePerpsQueries.js', () => ({ invalidatePerpsQueries: vi.fn() }));
vi.mock('#/helpers/perpsMutation.js', () => ({ publishPerpsMutation: mocks.publish }));
vi.mock('#/helpers/perpsOrderDraft.js', () => ({ markPerpsOrderDraftDeposited: mocks.markDeposited }));
vi.mock('#/helpers/swap/uploadSwapTx.js', () => ({ uploadSwapTx: vi.fn() }));
vi.mock('#/helpers/transfer/clampAmountToDelivered.js', () => ({ clampAmountToDelivered: vi.fn() }));
vi.mock('#/helpers/withSkipPinCodeCheck.js', () => ({ withSkipPinCodeCheck: vi.fn() }));
vi.mock('#/hooks/perps/useDepositArbitrumUsdcToHyperliquid.js', () => ({
    useDepositArbitrumUsdcToHyperliquid: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock('#/hooks/swap/useSwapExecuteCore.js', () => ({ useSwapExecuteCore: () => ({ execute: vi.fn() }) }));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedWalletAddresses: () => ({ evmAddress: '0x1', solanaAddress: 'sol', isPrivyReady: true }),
}));
vi.mock('#/store/embeddedWallets.js', () => ({ showEmbeddedWalletUIAtom: {} }));
vi.mock('#/store/index.js', () => ({ store: { set: vi.fn() } }));

function runDepositSuccess(options?: { settledByCaller?: boolean; onProgress?: (phase: string) => void }) {
    const mutation = useDepositToHyperliquid({ amount: '10', toastId: 'toast', ...options }) as unknown as {
        onSuccess(): Promise<void>;
    };
    return mutation.onSuccess();
}

describe('useDepositToHyperliquid success', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.close.mockResolvedValue(true);
        mocks.inIframe.value = true;
    });

    it('keeps the wallet open and returns to the order form the deposit started from', async () => {
        mocks.markDeposited.mockReturnValue(true);

        await runDepositSuccess();

        expect(mocks.publish).toHaveBeenCalledWith('deposit', 'success', { keepWalletOpen: true });
        expect(mocks.close).not.toHaveBeenCalled();
        expect(mocks.comeback).toHaveBeenCalledOnce();
        // The host shows its own toast for the published result.
        expect(mocks.enqueueSuccess).not.toHaveBeenCalled();
    });

    it('announces the deposit itself outside the iframe', async () => {
        mocks.markDeposited.mockReturnValue(true);
        mocks.inIframe.value = false;

        await runDepositSuccess();

        expect(mocks.enqueueSuccess).toHaveBeenCalledOnce();
        expect(mocks.comeback).toHaveBeenCalledOnce();
    });

    it('closes the wallet for a deposit that did not start from the order form', async () => {
        mocks.markDeposited.mockReturnValue(false);

        await runDepositSuccess();

        expect(mocks.publish).toHaveBeenCalledWith('deposit', 'success', { keepWalletOpen: false });
        expect(mocks.close).toHaveBeenCalledOnce();
        expect(mocks.enqueueSuccess).not.toHaveBeenCalled();
    });

    it('leaves a pending draft alone and the landing to a caller that settles the deposit (a Transfer)', async () => {
        await runDepositSuccess({ settledByCaller: true });

        expect(mocks.markDeposited).not.toHaveBeenCalled();
        // The host must neither close the wallet mid-Transfer nor post its own deposit toast.
        expect(mocks.publish).toHaveBeenCalledWith('deposit', 'success', { keepWalletOpen: true, silent: true });
        expect(mocks.close).not.toHaveBeenCalled();
        expect(mocks.comeback).not.toHaveBeenCalled();
        expect(mocks.enqueueSuccess).not.toHaveBeenCalled();
    });

    it('reports the balance refresh to a Transfer that follows its progress', async () => {
        const onProgress = vi.fn();

        await runDepositSuccess({ settledByCaller: true, onProgress });

        expect(onProgress).toHaveBeenCalledWith('settling');
    });
});
