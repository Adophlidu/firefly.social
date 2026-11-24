import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { getPositionsQueryKeys } from '#/helpers/polymarketPositionsCache.js';
import { useSignMessageWithPrivy } from '#/hooks/useSignMessageWithPrivy.js';
import type { PolymarketAccountData, PolymarketAutoRedeemAction } from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { getPolymarketWithdrawableAmountQueryOptions } from '#/queries/firefly/getPolymarketWithdrawableAmountQueryOptions.js';
import { getPolymarketUserValueQueryOptions } from '#/queries/polymarket/getPolymarketUserValueQueryOptions.js';
import { showEmbeddedWalletUIAtom } from '#/store/embeddedWallets.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';
import { store } from '#/store/index.js';

/**
 * Challenge flow for one auto-redeem toggle: fetch a fresh challenge, sign its message
 * verbatim with the MPC wallet, submit. The server sends the tx, so there is nothing to wait for.
 */
export function useAutoRedeem(account: PolymarketAccountData | undefined, onSuccess?: () => void) {
    const queryClient = useQueryClient();
    const signMessage = useSignMessageWithPrivy();

    return useMutation({
        mutationKey: ['polymarket-auto-redeem', account?.address],
        async mutationFn(action: PolymarketAutoRedeemAction) {
            if (!account) throw new Error('polymarket account is not ready');
            store.set(showEmbeddedWalletUIAtom, false);
            const { message } = await getFireflyEndpoint().polymarketAutoRedeemChallenge(action);
            const signature = await signMessage(message, account.address);
            return getFireflyEndpoint().polymarketSetAutoRedeem(action, {
                original_message: message,
                signature_message: signature,
            });
        },
        async onSuccess(_, action) {
            // Update the local flag only: the server caches the on-chain status (≤20s) and a
            // refetch right now could clobber the fresh state with the stale value.
            queryClient.setQueryData(
                getPolymarketAccountQueryOptions().queryKey,
                (old: PolymarketAccountData | undefined) =>
                    old ? { ...old, auto_redeem_enabled: action === 'enable' } : old,
            );
            if (action === 'enable') {
                enqueueSuccessMessage(<Trans>🎉 Auto Redeem enabled. All pending positions settled.</Trans>);
                // Enable sweeps every pending position server-side; mirror the claim flow's refresh list.
                const proxyAddress = account?.proxyAddress;
                if (proxyAddress) {
                    const proxy = proxyAddress.toLowerCase();
                    const positionsQueryKeys = getPositionsQueryKeys(proxyAddress);
                    await Promise.all([
                        queryClient.refetchQueries({ queryKey: positionsQueryKeys.current, exact: true, type: 'all' }),
                        queryClient.refetchQueries({ queryKey: positionsQueryKeys.closed, exact: true, type: 'all' }),
                        queryClient.refetchQueries({ queryKey: ['polymarket-claimable-proceeds', proxy], exact: true }),
                        queryClient.refetchQueries({
                            queryKey: getPolymarketWithdrawableAmountQueryOptions(proxyAddress).queryKey,
                            exact: true,
                            type: 'all',
                        }),
                        queryClient.refetchQueries({
                            queryKey: getPolymarketUserValueQueryOptions(proxyAddress).queryKey,
                            exact: true,
                            type: 'all',
                        }),
                    ]);
                    iframeBridgeProvider
                        .request(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
                            type: 'position-operation',
                            data: { action: 'settle-markets', address: proxyAddress },
                        })
                        .catch(() => {});
                }
            } else {
                enqueueSuccessMessage(<Trans>Auto Redeem disabled.</Trans>);
            }
            onSuccess?.();
        },
        onError(error: unknown, action) {
            const message = error instanceof Error ? error.message : String(error);
            enqueueErrorMessage(
                action === 'enable' ? (
                    <Trans>Failed to enable Auto Redeem</Trans>
                ) : (
                    <Trans>Failed to disable Auto Redeem</Trans>
                ),
                { description: message },
            );
        },
        onSettled() {
            store.set(showEmbeddedWalletUIAtom, true);
        },
    });
}
