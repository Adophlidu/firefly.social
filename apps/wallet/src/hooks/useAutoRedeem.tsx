import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Address } from 'viem';

import { enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { getPolymarketProfileBalanceQueryKey } from '#/helpers/polymarketBalanceCorrections.js';
import { toPolymarketClaimItem } from '#/helpers/polymarketClaim.js';
import { getPositionsQueryKeys } from '#/helpers/polymarketPositionsCache.js';
import { useSignMessageWithPrivy } from '#/hooks/useSignMessageWithPrivy.js';
import {
    mapPolymarketV2ToLegacy,
    type PolymarketAccountData,
    type PolymarketAutoRedeemAction,
    type PolymarketClaimResult,
    type PolymarketClaimV2Item,
} from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { getPolymarketWithdrawableAmountQueryOptions } from '#/queries/firefly/getPolymarketWithdrawableAmountQueryOptions.js';
import { getPolymarketUserValueQueryOptions } from '#/queries/polymarket/getPolymarketUserValueQueryOptions.js';
import { showEmbeddedWalletUIAtom } from '#/store/embeddedWallets.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';
import { store } from '#/store/index.js';

const REDEEMABLE_PAGE_LIMIT = 200;
const MAX_REDEEMABLE_PAGES = 20;
// Stay well below the backend's 50-position balance-lookup cap and relayer/Safe gas limits per batch tx.
const CLAIM_BATCH_SIZE = 20;

export type AutoRedeemCatchUpStatus = 'none' | 'empty' | 'settled' | 'partial' | 'failed';

export interface AutoRedeemMutationResult {
    response: PolymarketClaimResult;
    catchUp: AutoRedeemCatchUpStatus;
}

/**
 * Polymarket's official AutoRedeemer runs once at market resolution (winners only) and never sweeps
 * pre-existing resolved positions or losing shares. Enabling auto-redeem therefore settles all
 * already-finalized redeemable positions (both wins and losses) through the batch claim endpoint.
 */
async function settlePendingPositions(
    proxyAddress: Address,
    originalMessage: string,
    signatureMessage: string,
): Promise<AutoRedeemCatchUpStatus> {
    const endpoint = getFireflyEndpoint();
    const items: PolymarketClaimV2Item[] = [];
    const seenItems = new Set<string>();
    const seenCursors = new Set<string>();
    let cursor: string | null = null;
    let hasUnsettled = false;

    try {
        for (let pageIndex = 0; pageIndex < MAX_REDEEMABLE_PAGES; pageIndex += 1) {
            const page = await endpoint.getPolymarketPositions(proxyAddress, {
                status: 'REDEEMABLE',
                cursor,
                limit: REDEEMABLE_PAGE_LIMIT,
            });
            for (const raw of page.positions) {
                const position = mapPolymarketV2ToLegacy(raw, false);
                if (!position.isClaimable || position.shares <= 0) continue;
                if (position.isConfirming) {
                    hasUnsettled = true;
                    continue;
                }
                const item = toPolymarketClaimItem(position);
                if (!item) {
                    hasUnsettled = true;
                    continue;
                }
                const key = item.token_id?.trim() || item.condition_id.toLowerCase();
                if (seenItems.has(key)) continue;
                seenItems.add(key);
                items.push(item);
            }

            if (!page.nextCursor || seenCursors.has(page.nextCursor)) break;

            seenCursors.add(page.nextCursor);
            cursor = page.nextCursor;
            if (pageIndex === MAX_REDEEMABLE_PAGES - 1) hasUnsettled = true;
        }
    } catch {
        return 'failed';
    }

    if (items.length === 0) return hasUnsettled ? 'partial' : 'empty';

    let settledBatches = 0;
    for (let offset = 0; offset < items.length; offset += CLAIM_BATCH_SIZE) {
        const batch = items.slice(offset, offset + CLAIM_BATCH_SIZE);
        try {
            await endpoint.polymarketBatchClaimV2({
                items: batch,
                original_message: originalMessage,
                signature_message: signatureMessage,
            });
            settledBatches += 1;
        } catch {
            return settledBatches > 0 ? 'partial' : 'failed';
        }
    }

    return hasUnsettled ? 'partial' : 'settled';
}

/**
 * Challenge flow for one auto-redeem toggle: fetch a fresh challenge, sign its message
 * verbatim with the MPC wallet, submit the approval toggle, and on enable sweep existing
 * redeemable positions reusing that signature (claimV2 only verifies the signer).
 */
export function useAutoRedeem(
    account: PolymarketAccountData | undefined,
    onSuccess?: (result: AutoRedeemMutationResult) => void,
) {
    const queryClient = useQueryClient();
    const signMessage = useSignMessageWithPrivy();

    return useMutation({
        mutationKey: ['polymarket-auto-redeem', account?.address],
        async mutationFn(action: PolymarketAutoRedeemAction): Promise<AutoRedeemMutationResult> {
            if (!account) throw new Error('polymarket account is not ready');
            store.set(showEmbeddedWalletUIAtom, false);
            const { message } = await getFireflyEndpoint().polymarketAutoRedeemChallenge(action);
            const signature = await signMessage(message, account.address);
            const response = await getFireflyEndpoint().polymarketSetAutoRedeem(action, {
                original_message: message,
                signature_message: signature,
            });
            if (action !== 'enable') return { response, catchUp: 'none' };

            const catchUp = account.proxyAddress
                ? await settlePendingPositions(account.proxyAddress, message, signature)
                : 'empty';
            return { response, catchUp };
        },
        async onSuccess(data, action) {
            // Update the local flag only: the server caches the on-chain status (≤20s) and a
            // refetch right now could clobber the fresh state with the stale value.
            queryClient.setQueryData(
                getPolymarketAccountQueryOptions().queryKey,
                (old: PolymarketAccountData | undefined) =>
                    old ? { ...old, auto_redeem_enabled: action === 'enable' } : old,
            );
            if (action === 'enable') {
                if (data.catchUp === 'settled') {
                    enqueueSuccessMessage(<Trans>🎉 Auto Redeem enabled. All pending positions settled.</Trans>);
                } else if (data.catchUp === 'empty') {
                    enqueueSuccessMessage(<Trans>🎉 Auto Redeem enabled.</Trans>);
                } else {
                    enqueueSuccessMessage(<Trans>Auto Redeem enabled.</Trans>, {
                        description: (
                            <Trans>
                                Some pending positions could not be settled automatically. You can still claim or close
                                them manually.
                            </Trans>
                        ),
                    });
                }

                const proxyAddress = account?.proxyAddress;
                if (proxyAddress) {
                    const proxy = proxyAddress.toLowerCase();
                    const positionsQueryKeys = getPositionsQueryKeys(proxyAddress);
                    await Promise.allSettled([
                        queryClient.refetchQueries({ queryKey: positionsQueryKeys.current, exact: true, type: 'all' }),
                        queryClient.refetchQueries({ queryKey: positionsQueryKeys.closed, exact: true, type: 'all' }),
                        queryClient.refetchQueries({ queryKey: ['polymarket-claimable-proceeds', proxy], exact: true }),
                        queryClient.refetchQueries({
                            queryKey: getPolymarketProfileBalanceQueryKey(proxyAddress),
                            exact: true,
                            type: 'all',
                        }),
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
                        queryClient.invalidateQueries({ queryKey: ['polymarket-history-redeemable', proxy] }),
                        queryClient.invalidateQueries({ queryKey: ['polymarket-history-closed-positions', proxy] }),
                        queryClient.invalidateQueries({ queryKey: ['polymarket-user-activity', proxy] }),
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
            onSuccess?.(data);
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
