import { NetworkType } from '@dimensiondev/enums';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { type HistoryState, useNavigate } from '@tanstack/react-router';
import { useCallback, useState } from 'react';

import { type FormValues, RoutePath, useSendStepSearch } from '#/components/SendTransactionModal/types.js';
import { FundsNotArrivedError, TransactionStatusUncertainError } from '#/constants/error.js';
import {
    closeSnackbar,
    enqueueErrorMessage,
    enqueueLoadingMessage,
    enqueueSuccessMessage,
} from '#/helpers/enqueueMessage.js';
import { runSendLegs } from '#/helpers/send/runSendLegs.js';
import { captureSendCall, captureSendSuccess } from '#/helpers/send/sendTelemetry.js';
import type { TransferTokenRef } from '#/helpers/transfer/accounts/types.js';
import { useSendOnChainTransfer } from '#/hooks/send/useSendOnChainTransfer.js';
import type { TransferLegsContext } from '#/hooks/transfer/accounts/types.js';
import { usePerpsTransferLegs } from '#/hooks/transfer/accounts/usePerpsTransferAccount.js';
import { usePredictionsTransferLegs } from '#/hooks/transfer/accounts/usePredictionsTransferAccount.js';
import type { PolymarketWithdrawTarget } from '#/hooks/transfer/usePolymarketWithdrawToWallet.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { recordRecentRecipient } from '#/hooks/useRecentRecipients.js';
import { getTokenBalance } from '#/providers/solana/getTokenBalance.js';
import type { Token } from '#/providers/types/Transfer.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';

const TOAST_ID = 'composite-send';

/** The picked send token as the Polymarket withdraw target (leg A of a predictions send). */
function toPolymarketTarget(token: Token): PolymarketWithdrawTarget {
    return {
        id: String(token.id),
        chainId: token.chainId,
        symbol: token.symbol,
        name: token.name,
        logoUrl: token.logoUrl,
        decimals: token.decimals,
    };
}

/** The picked send token as the Relay destination (leg A of a perps send). */
function toTransferTokenRef(token: Token): TransferTokenRef {
    return { chainId: token.chainId, address: String(token.id), symbol: token.symbol, decimals: token.decimals };
}

/** Leg-B sizing on Solana: the SPL/native balance in raw units. */
async function readSolanaTokenBalance({
    walletAddress,
    tokenAddress,
    chainId,
}: {
    walletAddress: string;
    tokenAddress: string;
    chainId: number;
}): Promise<bigint> {
    const { value } = await getTokenBalance({ id: tokenAddress }, walletAddress, chainId);
    return BigInt(value);
}

/**
 * Executes a Send out of the Predictions/Perps account (FW-8185 §4) through
 * `runSendLegs`: withdraw-to-EOA on the account's existing transfer legs, then
 * the shared on-chain transfer to the recipient. The legs leave a success to
 * their caller, so this executor owns the toasts, telemetry, recents and
 * navigation. A leg-B failure never reaches `/send/failed`: its retry would
 * double-withdraw, and the funds are already safe in the EOA.
 */
export function useSendExecution({
    account,
    token,
    amount,
}: {
    account: 'predictions' | 'perps';
    token: Token;
    amount: string;
}) {
    const navigate = useNavigate();
    const sendSearch = useSendStepSearch();
    const [isComposing, setIsComposing] = useState(false);
    const { evmAddress, solanaAddress } = useEmbeddedWalletAddresses();

    const { data: polymarketAccount } = useQuery({
        ...getPolymarketAccountQueryOptions(),
        enabled: account === 'predictions',
    });

    const legsContext = {
        amount,
        fromToken: null,
        // Only the withdraw leg runs, and it lands in the Tokens account.
        pair: { from: account, to: 'tokens' as const },
        polymarketTarget: account === 'predictions' ? toPolymarketTarget(token) : null,
        proxyAddress: polymarketAccount?.proxyAddress,
        toastId: TOAST_ID,
    } satisfies TransferLegsContext;
    const predictionsLegs = usePredictionsTransferLegs(legsContext);
    const perpsLegs = usePerpsTransferLegs(legsContext);
    const legs = account === 'predictions' ? predictionsLegs : perpsLegs;

    const transferOnChain = useSendOnChainTransfer();

    const isPending = legs.isPending || isComposing;

    const execute = useCallback(
        (values: FormValues, expectedTokenAmount: string | null) => {
            const token = values.token;
            const networkType = token.networkType;
            const walletAddress = networkType === NetworkType.Ethereum ? evmAddress : solanaAddress;
            const walletType = networkType === NetworkType.Ethereum ? ('evm' as const) : ('sol' as const);

            captureSendCall({ values, walletAddress, walletType });

            enqueueLoadingMessage(<Trans>Withdrawing and sending...</Trans>, { toastId: TOAST_ID, dismissible: true });
            setIsComposing(true);
            void runSendLegs({
                from: account,
                legs,
                // Leg A's destination: perps relays the picked token onto its chain;
                // predictions delivers the whitelisted token itself and ignores it.
                withdraw: { amount: values.amount, destination: toTransferTokenRef(token) },
                sizing: {
                    walletAddress: walletAddress!,
                    tokenAddress: String(token.id),
                    chainId: token.chainId,
                    decimals: token.decimals,
                    ...(expectedTokenAmount === null ? {} : { expectedAmount: expectedTokenAmount }),
                    ...(isSolanaChain(token.chainId) ? { readBalance: readSolanaTokenBalance } : {}),
                },
                transferOnChain: (tokenAmount) => transferOnChain({ token, to: values.to, amount: tokenAmount }),
            })
                .then((outcome) => {
                    switch (outcome.kind) {
                        case 'done': {
                            captureSendSuccess({
                                values,
                                walletAddress,
                                walletType,
                                amount: outcome.amount,
                                hash: outcome.hash,
                            });
                            recordRecentRecipient(account, {
                                address: values.to,
                                networkType,
                                label: values.recipient?.handle,
                                avatar: values.recipient?.avatar,
                            });
                            closeSnackbar(TOAST_ID);
                            navigate({
                                to: RoutePath.Success,
                                search: sendSearch,
                                state: {
                                    ...values,
                                    amount: outcome.amount,
                                    hash: outcome.hash,
                                } as unknown as HistoryState,
                            });
                            return;
                        }
                        case 'failed':
                            closeSnackbar(TOAST_ID);
                            navigate({
                                to: RoutePath.Failed,
                                search: sendSearch,
                                state: { error: outcome.error } as unknown as HistoryState,
                            });
                            return;
                        case 'stopped-after-withdraw':
                            // The withdraw leg already toasted its delay; the funds are
                            // en route to the Tokens account, from which the user can
                            // send once they land.
                            closeSnackbar(TOAST_ID);
                            navigate({ to: '/' });
                            return;
                        case 'transfer-failed-after-withdraw':
                            // Never `/send/failed`: its retry would withdraw again. The
                            // funds are safe in the EOA (or, when nothing read back yet,
                            // still arriving).
                            if (FundsNotArrivedError.is(outcome.error)) {
                                enqueueSuccessMessage(<Trans>Your withdrawal is arriving later than usual.</Trans>, {
                                    toastId: TOAST_ID,
                                });
                            } else if (TransactionStatusUncertainError.is(outcome.error)) {
                                enqueueErrorMessage(
                                    <Trans>
                                        Transaction status unconfirmed. Check your activities before trying again.
                                    </Trans>,
                                    { toastId: TOAST_ID },
                                );
                            } else {
                                enqueueSuccessMessage(
                                    <Trans>Your funds are safe in your Firefly Token account.</Trans>,
                                    { toastId: TOAST_ID },
                                );
                            }
                            navigate({ to: '/' });
                            return;
                    }
                })
                .finally(() => {
                    setIsComposing(false);
                });
        },
        [account, evmAddress, legs, navigate, sendSearch, solanaAddress, transferOnChain],
    );

    return { execute, isPending, toastId: TOAST_ID };
}
