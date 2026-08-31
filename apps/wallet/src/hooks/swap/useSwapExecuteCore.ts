import { web3 } from '@coral-xyz/anchor';
import { PRIVY_CONNECTOR_ID, SOLANA_RPC_URL } from '@dimensiondev/constants/static';
import { SwapAccessPath } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { delay } from '@dimensiondev/utils/delay';
import { estimateSwapGas, waitForEthereumTransaction } from '@dimensiondev/web3/actions';
import { type ChainId, isSolanaChain } from '@dimensiondev/web3/chains';
import { getSolanaRPCUrl } from '@dimensiondev/web3/utils';
import { t } from '@lingui/core/macro';
import type { Provider as SolanaProvider } from '@reown/appkit-adapter-solana';
import {
    ConnectionController as CoreConnectionController,
    ProviderController as CoreProviderController,
} from '@reown/appkit-controllers';
import { useQueryClient } from '@tanstack/react-query';
import bs58 from 'bs58';
import { type ReactNode, useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';
import { type Address, type Hex, toHex } from 'viem';
import { type Connection, useConnections } from 'wagmi';
import { getWalletClient, sendTransaction } from 'wagmi/actions';

import { config } from '#/configs/wagmiClient.js';
import { privySolanaProvider } from '#/connectors/PrivySolanaWalletAdapter.js';
import { tryFreeGasTransaction } from '#/helpers/freeGas/tryFreeGasTransaction.js';
import { getUserFacingErrorMessage } from '#/helpers/getErrorMessage.js';
import { switchEvmConnectorChain } from '#/helpers/resolveEvmConnector.js';
import { signAndBroadcastSolanaTransaction } from '#/helpers/signAndBroadcastSolanaTransaction.js';
import type { BuildSwapAnalyticsParamsInput } from '#/helpers/swap/buildSwapAnalyticsParams.js';
import { createStockSwapExecution } from '#/helpers/swap/createStockSwapExecution.js';
import { executeEvmApproval } from '#/helpers/swap/executeEvmApproval.js';
import { fetchSwapQuote } from '#/helpers/swap/fetchSwapQuote.js';
import type { HandleSwapSuccessParams } from '#/helpers/swap/handleSwapSuccess.js';
import {
    resolveSwapEvmSigningWallet,
    resolveSwapSolanaSigningWallet,
} from '#/helpers/swap/resolveSwapSigningWallet.js';
import { signStockIntent } from '#/helpers/swap/signStockIntent.js';
import { isSameSwapChain, isStockPairNetworkMismatch, isStockSwap } from '#/helpers/swap/swapPairPolicy.js';
import { toastLoading } from '#/helpers/toastLoading.js';
import { getStockSwapQuoteQueryKey } from '#/hooks/swap/useSwapQuoteCore.js';
import { type AppKitSolanaWallet, useAppKitSolanaWallets } from '#/hooks/useAppKitSolanaWallets.js';
import { logger } from '#/lib/Logger.js';
import type { SwapEndpoint } from '#/providers/swap/swapEndpoint.js';
import type { StockIntentSignData, StockQuote, SwapToken, SwapTransaction } from '#/providers/swap/types.js';
import type { FreeGasTxType } from '#/providers/types/FreeGas.js';
import { getSlippagePercent, type SlippageValue } from '#/store/swap/swapSettings.js';
import type { SwapStep } from '#/store/swap/swapState.js';
import { getSwapEndpoint } from '#/store/swapEndpoint.js';

export type SwapSuccessParams = Omit<HandleSwapSuccessParams, 'refetchBalances' | 'analyticsParams'>;
export type SwapAnalyticsParams = Omit<BuildSwapAnalyticsParamsInput, 'solanaWalletName' | 'evmWalletName'>;

export enum SwapExecutionErrorCode {
    QuoteChanged = 'QUOTE_CHANGED',
    QuoteExpired = 'QUOTE_EXPIRED',
    UserRejected = 'USER_REJECTED',
    Failed = 'EXECUTION_FAILED',
}

export interface SwapExecutionError {
    code: SwapExecutionErrorCode;
    details: string;
}

function classifySwapExecutionError(error: unknown): SwapExecutionErrorCode {
    if (!(error instanceof Error)) return SwapExecutionErrorCode.Failed;
    const normalizedMessage = error.message.toLowerCase();
    if (
        (normalizedMessage.includes('quote') &&
            (normalizedMessage.includes('changed') || normalizedMessage.includes('does not match the quote'))) ||
        normalizedMessage.includes('reviewed minimum')
    ) {
        return SwapExecutionErrorCode.QuoteChanged;
    }
    if (normalizedMessage.includes('quote') && normalizedMessage.includes('expired')) {
        return SwapExecutionErrorCode.QuoteExpired;
    }
    if (
        normalizedMessage.includes('rejected') ||
        normalizedMessage.includes('denied') ||
        normalizedMessage.includes('cancelled')
    ) {
        return SwapExecutionErrorCode.UserRejected;
    }
    return SwapExecutionErrorCode.Failed;
}

interface ExecuteEvmSwapParams {
    quoteParams: Parameters<typeof fetchSwapQuote>[0];
    evmSigningWallet: Connection | null;
    fromToken: SwapToken;
    fromAmount: string;
    chainId: number;
    walletAddress: string;
    isCrossChain: boolean;
    toastId: string;
    endpoint: SwapEndpoint;
    setTxHash: (hash: string | null) => void;
    setFromAmount: (amount: string) => void;
    setSwapStep: (step: 'input' | 'review' | 'processing') => void;
    onSuccess?: (data: SwapSuccessParams) => Promise<void>;
    freeGasTxType?: FreeGasTxType;
    requestHostEvmRpc?: (args: {
        method: string;
        params?: unknown[] | object;
        walletAddress?: string;
    }) => Promise<unknown>;
}

type HostEvmRpcRequest = (args: {
    method: string;
    params?: unknown[] | object;
    walletAddress?: string;
}) => Promise<unknown>;

interface SendEvmSwapTransactionParams {
    tx: SwapTransaction;
    connector?: Connection['connector'];
    requestHostEvmRpc?: HostEvmRpcRequest;
    chainId: number;
    walletAddress: string;
    fromTokenAddress: string;
    freeGasTxType?: FreeGasTxType;
}

interface ExecuteStockEvmSwapParams {
    evmSigningWallet: Connection | null;
    fromToken: SwapToken;
    toToken: SwapToken;
    fromAmount: string;
    chainId: number;
    walletAddress: string;
    recipientAddress?: string;
    reviewedQuote: StockQuote;
    autoSlippage: boolean;
    slippagePercent: string;
    toastId: string;
    endpoint: SwapEndpoint;
    setTxHash: (hash: string | null) => void;
    setFromAmount: (amount: string) => void;
    setSwapStep: (step: SwapStep) => void;
    onSuccess?: (data: SwapSuccessParams) => Promise<void>;
    freeGasTxType?: FreeGasTxType;
    requestHostEvmRpc?: HostEvmRpcRequest;
}

interface ExecuteSolanaSwapParams {
    quoteResult: { tx: { data: string; to: string; value: string; gas?: string; gasPrice?: string } };
    solanaSigningWallet: {
        type: 'appkit' | 'privy';
        wallet: AppKitSolanaWallet;
    };
    chainId: number;
    isCrossChain: boolean;
    toastId: string;
    endpoint: SwapEndpoint;
    setTxHash: (hash: string | null) => void;
    setFromAmount: (amount: string) => void;
    setSwapStep: (step: 'input' | 'review' | 'processing') => void;
    onSuccess?: (data: SwapSuccessParams) => Promise<void>;
}
interface ExecuteSwapParams {
    fromToken: SwapToken | null;
    toToken: SwapToken | null;
    fromAmount: string;
    fromChainId: number | null;
    walletAddress: string | null;
    slippage: SlippageValue;
    toChainId: number;
    recipientAddress: string | null;
    isPrivyReady: boolean;
    areTokenKindsResolved?: boolean;
    accessPath: SwapAccessPath;
    throwError?: boolean;
    onStepChange: (step: SwapStep) => void;
    onFromAmountChange: (amount: string) => void;
    onSwapStart?: (data: SwapAnalyticsParams) => void;
    onSuccess: (data: SwapSuccessParams, eventParams: SwapAnalyticsParams) => Promise<void>;
    freeGasTxType?: FreeGasTxType;
}

async function sendEvmSwapTransaction({
    tx,
    connector,
    requestHostEvmRpc,
    chainId,
    walletAddress,
    fromTokenAddress,
    freeGasTxType,
}: SendEvmSwapTransactionParams): Promise<Hex> {
    const value = BigInt(tx.value || '0');
    const gas = await estimateSwapGas(config, {
        chainId,
        to: tx.to as Address,
        data: tx.data as Hex,
        value,
        account: walletAddress as Address,
    });

    if (freeGasTxType) {
        const freeGasResult = await tryFreeGasTransaction({
            chainId,
            txType: freeGasTxType,
            from: walletAddress as Address,
            to: tx.to as Address,
            data: tx.data as Hex,
            value: value.toString(),
            tokenAddress: fromTokenAddress,
        });
        if (freeGasResult.type === 'free-gas') return freeGasResult.hash as Hex;
    }

    if (connector) {
        return sendTransaction(config, {
            chainId: chainId as ChainId,
            connector,
            account: walletAddress as Address,
            to: tx.to as Address,
            data: tx.data as Hex,
            value,
            gas,
            ...(tx.gasPrice ? { gasPrice: BigInt(tx.gasPrice) } : {}),
        });
    }
    if (requestHostEvmRpc) {
        return (await requestHostEvmRpc({
            method: 'eth_sendTransaction',
            walletAddress,
            params: [
                {
                    from: walletAddress,
                    to: tx.to,
                    data: tx.data,
                    value: toHex(value),
                    gas: toHex(gas),
                    chainId: toHex(chainId),
                    ...(tx.gasPrice ? { gasPrice: toHex(BigInt(tx.gasPrice)) } : {}),
                },
            ],
        })) as Hex;
    }

    throw new Error('Selected EVM wallet is not available for transaction signing');
}

async function executeEvmSwap({
    quoteParams,
    evmSigningWallet,
    fromToken,
    fromAmount,
    chainId,
    walletAddress,
    isCrossChain,
    toastId,
    endpoint,
    setTxHash,
    setFromAmount,
    setSwapStep,
    onSuccess,
    freeGasTxType,
    requestHostEvmRpc,
}: ExecuteEvmSwapParams): Promise<void> {
    const connector = evmSigningWallet?.connector;
    if (!connector && !requestHostEvmRpc) {
        throw new Error('Selected EVM wallet connector is not available for signing');
    }

    if (connector) {
        await switchEvmConnectorChain(connector, chainId);
    } else {
        await requestHostEvmRpc?.({
            method: 'wallet_switchEthereumChain',
            walletAddress,
            params: [{ chainId: toHex(chainId) }],
        });
    }
    const quoteResult = await fetchSwapQuote(quoteParams);

    // Check and execute ERC20 approval if needed
    await executeEvmApproval({
        endpoint,
        fromToken,
        fromAmount,
        chainId,
        walletAddress,
        routerAddress: quoteResult.tx.to,
        connector,
        requestHostEvmRpc,
        isCrossChain,
        toChainId: quoteParams.toChainId,
        toTokenAddress: quoteParams.toTokenAddress,
        slippage: quoteParams.slippagePercent,
        recipientAddress: quoteParams.recipientAddress,
    });

    const hash = await sendEvmSwapTransaction({
        tx: quoteResult.tx,
        connector,
        requestHostEvmRpc,
        chainId,
        walletAddress,
        fromTokenAddress: fromToken.address,
        freeGasTxType,
    });

    setTxHash(hash);

    // Show loading toast, reset amount
    toastLoading(t`Confirming your transaction...`, { id: toastId });
    setFromAmount('');
    setSwapStep('input');

    // Wait for on-chain confirmation
    await waitForEthereumTransaction(config, chainId, hash);

    if (onSuccess) {
        await onSuccess({
            hash,
            chainId,
            isCrossChain,
            isSolana: false,
            toastId,
            endpoint,
        });
    }
}

async function executeStockEvmSwap({
    evmSigningWallet,
    fromToken,
    toToken,
    fromAmount,
    chainId,
    walletAddress,
    recipientAddress,
    reviewedQuote,
    autoSlippage,
    slippagePercent,
    toastId,
    endpoint,
    setTxHash,
    setFromAmount,
    setSwapStep,
    onSuccess,
    freeGasTxType,
    requestHostEvmRpc,
}: ExecuteStockEvmSwapParams): Promise<void> {
    const connector = evmSigningWallet?.connector;
    if (!connector && !requestHostEvmRpc) {
        throw new Error('Selected EVM wallet connector is not available for signing');
    }

    if (connector) {
        await switchEvmConnectorChain(connector, chainId);
    } else {
        await requestHostEvmRpc?.({
            method: 'wallet_switchEthereumChain',
            walletAddress,
            params: [{ chainId: toHex(chainId) }],
        });
    }

    await executeEvmApproval({
        endpoint,
        fromToken,
        fromAmount,
        chainId,
        walletAddress,
        routerAddress: '',
        connector,
        requestHostEvmRpc,
        toChainId: chainId,
        toTokenAddress: toToken.address,
        slippage: slippagePercent,
        recipientAddress,
        isStockSwap: true,
    });

    const execution = await createStockSwapExecution({
        endpoint,
        fromToken,
        toToken,
        amount: fromAmount,
        chainId,
        walletAddress,
        recipientAddress,
        reviewedQuote,
        autoSlippage,
        slippagePercent,
        signIntent: async (signData: StockIntentSignData) => {
            return signStockIntent({
                walletAddress,
                signData,
                request: async (args) => {
                    if (connector) {
                        const walletClient = await getWalletClient(config, { connector });
                        return walletClient.request({ method: args.method, params: args.params } as never);
                    }
                    if (requestHostEvmRpc) return requestHostEvmRpc(args);
                    throw new Error('Selected EVM wallet is not available for typed-data signing');
                },
            });
        },
    });

    const hash =
        execution.kind === 'intent'
            ? execution.orderUid
            : await sendEvmSwapTransaction({
                  tx: execution.tx,
                  connector,
                  requestHostEvmRpc,
                  chainId,
                  walletAddress,
                  fromTokenAddress: fromToken.address,
                  freeGasTxType,
              });
    setTxHash(hash);
    toastLoading(execution.kind === 'intent' ? t`Submitting your order...` : t`Confirming your transaction...`, {
        id: toastId,
    });
    setFromAmount('');
    setSwapStep('input');

    if (execution.kind === 'transaction') {
        await waitForEthereumTransaction(config, chainId, hash as Hex);
    }

    if (onSuccess) {
        await onSuccess({
            hash,
            chainId,
            isCrossChain: false,
            isSolana: false,
            isIntent: execution.kind === 'intent',
            toastId,
            endpoint,
        });
    }
}

function requestHostEvmRpc(args: { method: string; params?: unknown[] | object; walletAddress?: string }) {
    return iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC, args);
}

async function executeSolanaSwap({
    quoteResult,
    solanaSigningWallet,
    chainId,
    isCrossChain,
    toastId,
    endpoint,
    setTxHash,
    setFromAmount,
    setSwapStep,
    onSuccess,
}: ExecuteSolanaSwapParams): Promise<void> {
    const txBytes = bs58.decode(quoteResult.tx.data);
    const transaction = web3.VersionedTransaction.deserialize(txBytes);

    // Ensure the wallet is connected to the correct chain before signing
    await CoreConnectionController.switchConnection({
        connection: solanaSigningWallet.wallet.connection,
        namespace: 'solana',
    });

    let hash: string;
    if (
        solanaSigningWallet.type !== 'privy' ||
        solanaSigningWallet.wallet.connection.connectorId !== PRIVY_CONNECTOR_ID
    ) {
        const provider = CoreProviderController.state.providers.solana as SolanaProvider;
        if (!provider) throw new Error('AppKit Solana provider not available');

        const connection = new web3.Connection(getSolanaRPCUrl({ httpUrl: SOLANA_RPC_URL }), 'confirmed');
        const signature = await provider.sendTransaction(transaction, connection);
        hash = typeof signature === 'string' ? signature : bs58.encode(signature);
    } else {
        // Use Privy signing path
        hash = await signAndBroadcastSolanaTransaction(privySolanaProvider, transaction);
    }
    setTxHash(hash);

    // Show loading toast, reset amount
    toastLoading(t`Confirming your transaction...`, { id: toastId });
    setFromAmount('');
    setSwapStep('input');

    // Wait for on-chain confirmation by polling signature status.
    // Using getLatestBlockhash AFTER broadcast is unreliable — lastValidBlockHeight
    // may already be in the past, causing confirmTransaction to reject a succeeded tx.
    const connection = new web3.Connection(getSolanaRPCUrl({ httpUrl: SOLANA_RPC_URL }), 'confirmed');
    let confirmed = false;
    for (let i = 0; i < 60; i += 1) {
        const statuses = await connection.getSignatureStatuses([hash]);
        const status = statuses.value[0];
        if (status?.err) {
            throw new Error(`Transaction failed on-chain: ${JSON.stringify(status.err)}`);
        }
        if (status?.confirmationStatus === 'confirmed' || status?.confirmationStatus === 'finalized') {
            confirmed = true;
            break;
        }
        await new Promise<void>((resolve) => setTimeout(resolve, 1000));
    }

    if (!confirmed) {
        throw new Error('Transaction confirmation timeout');
    }

    if (onSuccess) {
        await onSuccess({
            hash,
            chainId,
            isCrossChain,
            isSolana: true,
            toastId,
            endpoint,
        });
    }
}

export function useSwapExecuteCore({
    fromToken,
    toToken,
    fromAmount,
    fromChainId,
    walletAddress,
    slippage,
    toChainId,
    recipientAddress,
    isPrivyReady,
    areTokenKindsResolved = true,
    accessPath,
    throwError,
    onStepChange,
    onFromAmountChange,
    onSuccess,
    onSwapStart,
    freeGasTxType,
}: ExecuteSwapParams) {
    const [error, setError] = useState<string | null>(null);
    const [executionError, setExecutionError] = useState<SwapExecutionError | null>(null);
    const [txHash, setTxHash] = useState<string | null>(null);
    const stockQuoteRefreshKeyRef = useRef<string | null>(null);
    const queryClient = useQueryClient();

    const appKitSolanaWallets = useAppKitSolanaWallets(false);
    const connections = useConnections();

    const preferEmbeddedSigner = accessPath === SwapAccessPath.WalletGUI;
    const evmSigningWallet = resolveSwapEvmSigningWallet(connections, walletAddress, {
        preferEmbedded: preferEmbeddedSigner,
    });
    const solanaSigningWallet = resolveSwapSolanaSigningWallet(walletAddress, appKitSolanaWallets, {
        preferEmbedded: preferEmbeddedSigner,
    });

    const clearError = useCallback(() => {
        setError(null);
        setExecutionError(null);
    }, []);

    const [{ loading }, execute] = useAsyncFn(
        async (reviewedStockQuote?: StockQuote | null) => {
            clearError();
            if (!areTokenKindsResolved) {
                setError('Token classification is still loading');
                return;
            }
            if (!fromToken || !toToken || !fromAmount || !fromChainId || !isPrivyReady) {
                setError('Missing swap parameters');
                return;
            }

            if (!walletAddress) {
                setError('Wallet not connected');
                return;
            }

            setTxHash(null);
            stockQuoteRefreshKeyRef.current = null;
            onStepChange('processing');

            const toastId = `swap-${Date.now()}`;
            const isSolana = isSolanaChain(fromChainId);

            const slippagePercent = getSlippagePercent(slippage);
            const shouldUseStockSwap = isStockSwap(fromToken, toToken);

            try {
                if (shouldUseStockSwap && !reviewedStockQuote) {
                    throw new Error('Quote changed — review again');
                }
                const endpoint = getSwapEndpoint();
                const isCrossChain = !isSameSwapChain(toChainId, fromChainId);
                if (isStockPairNetworkMismatch(fromToken, toToken)) {
                    throw new Error(t`Not supported for Tokenized Stocks`);
                }

                const analyticsParams: SwapAnalyticsParams = {
                    walletAddress,
                    isSolana,
                    fromToken,
                    toToken,
                    fromAmount,
                    fromChainId,
                    toChainId: toChainId ?? fromChainId,
                    isCrossChain,
                    accessPath,
                };
                onSwapStart?.(analyticsParams);

                const quoteParams = {
                    endpoint,
                    isCrossChain,
                    fromTokenAddress: fromToken.address,
                    toTokenAddress: toToken.address,
                    amount: fromAmount,
                    fromChainId,
                    toChainId: toChainId ?? fromChainId,
                    fromDecimals: fromToken.decimals,
                    slippagePercent: slippagePercent.toString(),
                    walletAddress,
                    recipientAddress: recipientAddress ?? undefined,
                };
                if (isSolana) {
                    if (!solanaSigningWallet) throw new Error('Selected Solana wallet is not available for signing');
                    let quoteResult: Awaited<ReturnType<typeof fetchSwapQuote>>;
                    if (shouldUseStockSwap) {
                        if (!reviewedStockQuote) throw new Error('Quote changed — review again');
                        const execution = await createStockSwapExecution({
                            endpoint,
                            fromToken,
                            toToken,
                            amount: fromAmount,
                            chainId: fromChainId,
                            walletAddress,
                            recipientAddress: recipientAddress ?? undefined,
                            reviewedQuote: reviewedStockQuote,
                            autoSlippage: false,
                            slippagePercent: slippagePercent.toString(),
                            signIntent: async () => {
                                throw new Error('Stock intent is not supported on Solana');
                            },
                        });
                        if (execution.kind !== 'transaction') {
                            throw new Error('Stock intent is not supported on Solana');
                        }
                        quoteResult = { tx: execution.tx };
                    } else {
                        quoteResult = await fetchSwapQuote(quoteParams);
                    }

                    await executeSolanaSwap({
                        quoteResult,
                        solanaSigningWallet,
                        chainId: fromChainId,
                        isCrossChain: shouldUseStockSwap ? false : isCrossChain,
                        toastId,
                        endpoint,
                        setTxHash,
                        setFromAmount: onFromAmountChange,
                        setSwapStep: onStepChange,
                        onSuccess: (data) => onSuccess(data, analyticsParams),
                    });
                } else {
                    const canUseHostExternalSigner =
                        accessPath !== SwapAccessPath.WalletGUI && !evmSigningWallet?.connector;
                    if (!evmSigningWallet?.connector && !canUseHostExternalSigner) {
                        throw new Error('Selected EVM wallet is not available for signing');
                    }
                    if (shouldUseStockSwap) {
                        if (!reviewedStockQuote) throw new Error('Quote changed — review again');
                        await executeStockEvmSwap({
                            evmSigningWallet,
                            fromToken,
                            toToken,
                            fromAmount,
                            chainId: fromChainId,
                            walletAddress,
                            recipientAddress: recipientAddress ?? undefined,
                            reviewedQuote: reviewedStockQuote,
                            // The Review minimum is calculated from this fixed percentage. Adaptive OKX
                            // slippage is only known after order creation and could silently weaken it.
                            autoSlippage: false,
                            slippagePercent: slippagePercent.toString(),
                            toastId,
                            endpoint,
                            setTxHash,
                            setFromAmount: onFromAmountChange,
                            setSwapStep: onStepChange,
                            onSuccess: (data) => onSuccess(data, analyticsParams),
                            freeGasTxType,
                            requestHostEvmRpc: canUseHostExternalSigner ? requestHostEvmRpc : undefined,
                        });
                    } else {
                        await executeEvmSwap({
                            quoteParams,
                            evmSigningWallet,
                            fromToken,
                            fromAmount,
                            chainId: fromChainId,
                            walletAddress,
                            isCrossChain,
                            toastId,
                            endpoint,
                            setTxHash,
                            setFromAmount: onFromAmountChange,
                            setSwapStep: onStepChange,
                            onSuccess: (data) => onSuccess(data, analyticsParams),
                            freeGasTxType,
                            requestHostEvmRpc: canUseHostExternalSigner ? requestHostEvmRpc : undefined,
                        });
                    }
                }
            } catch (err) {
                let errorMessage: ReturnType<typeof t> | ReactNode = t`Your transaction failed.`;
                const errorCode = classifySwapExecutionError(err);
                const isUserRejection = errorCode === SwapExecutionErrorCode.UserRejected;

                if (isUserRejection) {
                    errorMessage = t`User rejected`;
                    // icon of `loading` is exactly matching the design.
                    toastLoading(errorMessage, { id: toastId });
                    await delay(2000);
                    toast.dismiss(toastId);
                } else if (errorCode === SwapExecutionErrorCode.QuoteChanged) {
                    errorMessage = t`Quote Updated — Review Again`;
                    toast.error(errorMessage, { id: toastId });
                } else if (errorCode === SwapExecutionErrorCode.QuoteExpired) {
                    errorMessage = t`Quote Expired — Refresh`;
                    toast.error(errorMessage, { id: toastId });
                } else {
                    logger.error('Swap execution failed:', err);
                    if (err instanceof Error && err.message.toLowerCase().includes('min return not reached')) {
                        errorMessage = t`Transaction failed: minimum return amount not reached. Try increasing slippage.`;
                    } else {
                        errorMessage = getUserFacingErrorMessage(err).message;
                    }
                    toast.error(errorMessage, { id: toastId });
                }
                const errorDetails = getUserFacingErrorMessage(err).details;
                setError(errorDetails);
                setExecutionError({ code: errorCode, details: errorDetails });
                onStepChange('input');

                const shouldRefreshStockQuote =
                    errorCode === SwapExecutionErrorCode.QuoteChanged ||
                    errorCode === SwapExecutionErrorCode.QuoteExpired;
                if (shouldRefreshStockQuote && shouldUseStockSwap) {
                    const queryKey = getStockSwapQuoteQueryKey({
                        fromToken,
                        toToken,
                        amount: fromAmount,
                        slippagePercent,
                        walletAddress,
                        recipientAddress,
                    });
                    const refreshKey = JSON.stringify(queryKey);
                    if (stockQuoteRefreshKeyRef.current !== refreshKey) {
                        stockQuoteRefreshKeyRef.current = refreshKey;

                        try {
                            const endpoint = getSwapEndpoint();
                            await queryClient.fetchQuery({
                                queryKey,
                                queryFn: () =>
                                    endpoint.getStockQuote({
                                        fromTokenAddress: fromToken.address,
                                        toTokenAddress: toToken.address,
                                        amount: fromAmount,
                                        chainId: fromChainId,
                                        fromDecimals: fromToken.decimals,
                                        userWalletAddress: walletAddress,
                                        swapReceiverAddress: recipientAddress ?? undefined,
                                        slippagePercent: slippagePercent.toString(),
                                    }),
                                staleTime: 0,
                                retry: false,
                            });
                        } catch (refreshError) {
                            logger.error('Failed to refresh a stale stock quote:', refreshError);
                        }
                    }
                }

                if (throwError) throw err;
            }
        },
        [
            fromToken,
            toToken,
            fromAmount,
            fromChainId,
            walletAddress,
            slippage,
            toChainId,
            recipientAddress,
            isPrivyReady,
            areTokenKindsResolved,
            evmSigningWallet,
            solanaSigningWallet,
            accessPath,
            throwError,
            onStepChange,
            onFromAmountChange,
            onSuccess,
            onSwapStart,
            freeGasTxType,
            clearError,
            queryClient,
        ],
    );

    return {
        error,
        executionError,
        txHash,
        loading,
        execute,
        clearError,
    };
}
