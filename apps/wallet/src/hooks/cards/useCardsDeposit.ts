import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import {
    RenaissTransferStatus,
    type RenaissTransferStatusResponse,
    type RenaissUnsignedTransaction,
} from '@dimensiondev/renaiss/types';
import { createWagmiPublicClient } from '@dimensiondev/web3/actions/createWagmiPublicClient';
import { resolvePublicRpcUrl } from '@dimensiondev/web3/utils/resolvePublicRpcUrl';
import { t } from '@lingui/core/macro';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { type Address, type Hex, parseUnits } from 'viem';
import { type Config, useConfig } from 'wagmi';
import { sendTransaction, waitForTransactionReceipt } from 'wagmi/actions';

import { InsufficientGasError } from '#/constants/error.js';
import { notifyCardsWalletChanged } from '#/helpers/cards/notifyCardsWalletChanged.js';
import {
    RenaissTransferFailedError,
    waitForRenaissTransferStatus,
} from '#/helpers/cards/waitForRenaissTransferStatus.js';
import { tryFreeGasTransaction } from '#/helpers/freeGas/tryFreeGasTransaction.js';
import { holdHostStandby } from '#/helpers/holdHostStandby.js';
import { resolveEvmConnector, switchEvmConnectorChain } from '#/helpers/resolveEvmConnector.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { withSkipPinCodeCheck } from '#/helpers/withSkipPinCodeCheck.js';
import { useEnsureRenaissAccount } from '#/hooks/cards/useEnsureRenaissAccount.js';
import { useEmbeddedEvmWalletContext } from '#/hooks/useCachedWalletAddresses.js';
import { prepareRenaissDeposit } from '#/providers/renaiss/renaissApi.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

/** The Tokens-account token a Cards deposit spends: any EVM token Relay can route into the account's USDT. */
interface CardsDepositToken {
    chainId: number;
    address: string;
    decimals: number;
    symbol: string;
    /** USD per token, for the success telemetry only. */
    price?: number;
}

interface CardsDepositParams {
    /** In units of `token`, as typed. */
    amount: string;
    token: CardsDepositToken;
    /**
     * The Cards account setup (AC-38): `setting-up` before the account is created, which can take
     * minutes, then `ready` once it is; not called when the account already exists.
     */
    onAccountStatus?: (status: 'setting-up' | 'ready') => void;
}

interface UseCardsDepositOptions {
    /** `transfer` for the Tokens → Cards leg (default), `deposit` for a deposit screen. */
    kind?: 'deposit' | 'transfer';
}

interface BroadcastParams {
    wagmiConfig: Config;
    tx: RenaissUnsignedTransaction;
    chainId: number;
    from: Address;
    txType: FreeGasTxType;
}

/** Sends a backend-built transaction from the Privy wallet: free gas first, then user-paid gas. */
async function broadcast({ wagmiConfig, tx, chainId, from, txType }: BroadcastParams): Promise<Hex> {
    const to = tx.to as Address;
    const data = tx.data as Hex;
    const value = BigInt(tx.value || '0');

    const freeGas = await tryFreeGasTransaction({
        chainId,
        txType,
        from,
        to,
        data,
        value: value.toString(),
    });
    if (freeGas.type === 'free-gas') return freeGas.hash as Hex;

    const client = createWagmiPublicClient(chainId, resolvePublicRpcUrl(chainId));
    const estimated = await client.estimateGas({ account: from, to, data, value });
    const gas = (estimated * 120n) / 100n;
    const [gasPrice, nativeBalance] = await Promise.all([client.getGasPrice(), client.getBalance({ address: from })]);
    if (nativeBalance < gas * gasPrice + value) throw new InsufficientGasError();

    const connector = await resolveEvmConnector(from, PRIVY_CONNECTOR_ID);
    if (connector) await switchEvmConnectorChain(connector, chainId);
    return sendTransaction(wagmiConfig, {
        // The Renaiss chain (BSC) and every chain the token picker offers are wagmi chains.
        chainId: chainId as Config['chains'][number]['id'],
        connector: connector ?? undefined,
        account: from,
        to,
        data,
        value,
        gas,
    });
}

/**
 * Moves a token of the Tokens account (Privy EVM wallet) into the Cards account: ensures the Renaiss
 * account has a hosted EOA (reporting a setup through `onAccountStatus`), asks the backend for the transaction(s) (`wallet/deposit/prepare` with
 * the source token and chain: a plain transfer for the Renaiss USDT, a Relay swap or bridge into the
 * account's USDT for any other EVM token), broadcasts the approval when there is one and then the
 * transaction (free gas first, on the source chain), and polls the deposit status on the source chain
 * every 3 s for up to 5 minutes. Resolves the final status: `success`, or `pending` when the deadline
 * passed (show "still processing"); `fail` rejects with `RenaissTransferFailedError`. A rejected
 * signature rejects with the wallet's error. Missing native gas rejects with `InsufficientGasError`.
 * A second call while one runs rejects.
 */
export function useCardsDeposit({ kind = 'transfer' }: UseCardsDepositOptions = {}) {
    const queryClient = useQueryClient();
    const wagmiConfig = useConfig();
    const { address: evmAddress } = useEmbeddedEvmWalletContext();
    const { ensureAccount } = useEnsureRenaissAccount();
    const busyRef = useRef(false);

    return useMutation<RenaissTransferStatusResponse, Error, CardsDepositParams>({
        mutationFn: async ({ amount, token, onAccountStatus }) => {
            if (busyRef.current) throw new Error(t`A Cards deposit is already in progress.`);
            if (!evmAddress) throw new Error(t`Your wallet is not ready yet.`);
            busyRef.current = true;
            // Minutes of account setup, signing and polling: the host must not reload the iframe meanwhile.
            const release = holdHostStandby('cards-transfer');

            try {
                // A deposit needs only the hosted EOA, not the finished setup (Permit2).
                let settingUp = false;
                const account = await ensureAccount({
                    until: 'deposit',
                    onSetup: () => {
                        settingUp = true;
                        onAccountStatus?.('setting-up');
                    },
                });
                if (settingUp) onAccountStatus?.('ready');
                if (!account.depositAddress) throw new Error(t`Your Cards account is not ready yet.`);
                const prepared = await prepareRenaissDeposit({
                    amount: parseUnits(amount, token.decimals).toString(),
                    fromAddress: evmAddress,
                    tokenAddress: token.address,
                    chainId: token.chainId,
                });
                const sourceChainId = prepared.transaction.chainId ?? token.chainId;

                const hash = await withSkipPinCodeCheck(async () => {
                    if (prepared.approveTransaction) {
                        const chainId = prepared.approveTransaction.chainId ?? token.chainId;
                        const approveHash = await broadcast({
                            wagmiConfig,
                            tx: prepared.approveTransaction,
                            chainId,
                            from: evmAddress,
                            txType: FreeGasTxType.TokenApprove,
                        });
                        await waitForTransactionReceipt(wagmiConfig, {
                            hash: approveHash,
                            chainId: chainId as Config['chains'][number]['id'],
                        });
                    }
                    return broadcast({
                        wagmiConfig,
                        tx: prepared.transaction,
                        chainId: sourceChainId,
                        from: evmAddress,
                        txType: FreeGasTxType.TokenTransfer,
                    });
                });

                const status = await waitForRenaissTransferStatus('deposit', hash, { chainId: sourceChainId });
                if (status.status === RenaissTransferStatus.Fail) throw new RenaissTransferFailedError(status);
                if (status.status === RenaissTransferStatus.Success) {
                    captureWalletTelemetryEvent(WalletTelemetryEventId.CARDS_DEPOSIT_SUCCESS, {
                        amount_usd: token.price === undefined ? undefined : (Number(amount) * token.price).toFixed(2),
                    });
                    void queryClient.invalidateQueries({ queryKey: ['token-balance'] });
                    // The Tokens side of the wallet total reads this list, not the token balance.
                    void queryClient.invalidateQueries({ queryKey: ['multi-chain-token'] });
                    notifyCardsWalletChanged({ kind, hash });
                }
                return status;
            } finally {
                busyRef.current = false;
                release();
            }
        },
    });
}
