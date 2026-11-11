import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type Address, parseUnits } from 'viem';
import { polygon } from 'viem/chains';
import { useConnectors, useSignMessage } from 'wagmi';

import { useComeback } from '#/components/useComeback.js';
import {
    closeSnackbar,
    enqueueErrorMessage,
    enqueueLoadingMessage,
    enqueueSuccessMessage,
} from '#/helpers/enqueueMessage.js';
import { optimisticSubtractBalance } from '#/helpers/polymarketBalanceCache.js';
import { switchEvmConnectorChain } from '#/helpers/resolveEvmConnector.js';
import type { TransferProgressReporter } from '#/helpers/transfer/progress.js';
import { waitForPolymarketWithdraw } from '#/helpers/waitForPolymarketWithdraw.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { getPolymarketProfileListQueryOptions } from '#/queries/firefly/getPolymarketProfileListQueryOptions.js';
import { getPolymarketUserValueQueryOptions } from '#/queries/polymarket/getPolymarketUserValueQueryOptions.js';
import { showEmbeddedWalletUIAtom } from '#/store/embeddedWallets.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';
import { store } from '#/store/index.js';

/** Withdraw target: a Polymarket whitelisted token (shape of `useWithdrawToken`'s result). */
export interface PolymarketWithdrawTarget {
    id: string;
    chainId: number;
    symbol: string;
    name?: string;
    logoUrl?: string;
    decimals?: number;
}

interface Options {
    /** Withdrawal destination token; to the user's own embedded wallet on its chain. */
    targetToken: PolymarketWithdrawTarget | null;
    proxyAddress?: Address;
    /** USD amount, 2 decimals max. */
    amount: string;
    toastId: string;
    onSettled?: () => void;
    /**
     * The caller awaits the mutation and owns what follows a success (the toasts and where it lands),
     * as the Transfer and Send executors do; the hook still refreshes the balances and reports its failure.
     */
    settledByCaller?: boolean;
    /** The Transfer page reports each phase on its own toast; without it the hook toasts as before. */
    onProgress?: TransferProgressReporter;
}

interface WithdrawVariables {
    /** Withdraw this USD amount instead of the rendered one: a Transfer leg withdraws the amount it is called with. */
    amount?: string;
}

/**
 * Polymarket withdrawal to the user's own embedded wallet, extracted from
 * `/bet/withdraw` for the unified Transfer page (FW-8185): sign → withdraw v2 →
 * wait for the bridge → upload the record, with the same balance corrections.
 */
export function usePolymarketWithdrawToWallet({
    targetToken,
    proxyAddress,
    amount,
    toastId,
    onSettled,
    settledByCaller = false,
    onProgress,
}: Options) {
    const queryClient = useQueryClient();
    const comeback = useComeback('/bet');
    const connectors = useConnectors();
    const { evmAddress, solanaAddress } = useEmbeddedWalletAddresses();
    const { mutateAsync } = useSignMessage();

    const receiverAddress = !targetToken ? null : isSolanaChain(targetToken.chainId) ? solanaAddress : evmAddress;

    return useMutation({
        mutationFn: async (variables: WithdrawVariables | void) => {
            if (!targetToken) throw new Error('No token selected');
            if (!proxyAddress) throw new Error('Polymarket account not ready');
            if (!receiverAddress) throw new Error('Embedded wallet not ready');

            if (!settledByCaller) {
                enqueueLoadingMessage(<Trans>Withdrawing funds to your Firefly wallet...</Trans>, {
                    toastId,
                    dismissible: true,
                });
            }
            store.set(showEmbeddedWalletUIAtom, false);
            const parsedAmount = parseUnits(variables?.amount ?? amount, 6);
            const connector = connectors.find((c) => c.id === PRIVY_CONNECTOR_ID);
            // The signature is chain-agnostic, but Privy's modal labels it with the
            // connector's current chain — align it with the withdraw target so it
            // doesn't mislead (FW-8273). A failed switch must not block the withdraw.
            if (connector && !isSolanaChain(targetToken.chainId)) {
                await switchEvmConnectorChain(connector, targetToken.chainId).catch(() => {});
            }
            const originalMessage = 'polymarket withdraw';
            onProgress?.('signing');
            const signature = await mutateAsync({
                message: originalMessage,
                connector,
            });
            onProgress?.('submitting');
            const { hash, isDepositAddress } = await getFireflyEndpoint().polymarketWithdraw(
                parsedAmount.toString(),
                targetToken.id,
                targetToken.chainId,
                originalMessage,
                signature,
            );

            onProgress?.('bridging');
            const status = await waitForPolymarketWithdraw(hash, targetToken.chainId !== polygon.id, isDepositAddress);
            if (!status) {
                throw new Error('Failed to confirm withdraw status from Firefly');
            }

            await getFireflyEndpoint().polymarketWithdrawUpload(
                proxyAddress,
                receiverAddress,
                parsedAmount.toString(),
                hash,
            );
            return { hash };
        },
        async onSuccess(_data, variables) {
            store.set(showEmbeddedWalletUIAtom, true);
            optimisticSubtractBalance(queryClient, proxyAddress!, variables?.amount ?? amount);
            onProgress?.('settling');
            const profileQuery = getPolymarketProfileListQueryOptions(proxyAddress!, true);

            await Promise.allSettled([
                queryClient.refetchQueries({ queryKey: profileQuery.queryKey, exact: true, type: 'all' }),
                queryClient.refetchQueries({
                    queryKey: getPolymarketUserValueQueryOptions(proxyAddress!).queryKey,
                    exact: true,
                    type: 'all',
                }),
                queryClient.refetchQueries({ queryKey: ['polymarket-balance'] }),
                queryClient.invalidateQueries({
                    queryKey: ['multi-chain-token'],
                }),
            ]);
            // A caller that settles the withdraw keeps its toast for what it does next.
            if (settledByCaller) return;
            closeSnackbar(toastId);
            enqueueSuccessMessage(<Trans>Your funds have been withdrawn to your Firefly wallet.</Trans>);
            comeback();
        },
        onError(error: unknown) {
            store.set(showEmbeddedWalletUIAtom, true);
            closeSnackbar(toastId);
            enqueueErrorMessage(<Trans>Failed to withdraw.</Trans>, {
                description: (error instanceof Error ? error.message : String(error)).split('\n')[0],
            });
        },
        onSettled,
    });
}
