import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { createWagmiPublicClient } from '@dimensiondev/web3/actions/createWagmiPublicClient';
import { resolvePublicRpcUrl } from '@dimensiondev/web3/utils/resolvePublicRpcUrl';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type Address, encodeFunctionData, erc20Abi, parseUnits } from 'viem';
import { useConfig } from 'wagmi';
import { simulateContract, waitForTransactionReceipt, writeContract } from 'wagmi/actions';

import { InsufficientGasError, TransactionStatusUncertainError } from '#/constants/error.js';
import {
    ARBITRUM_CHAIN_ID,
    ARBITRUM_USDC_ADDRESS,
    ARBITRUM_USDC_DECIMALS,
    HYPERLIQUID_DEPOSIT_ADDRESS,
} from '#/constants/hyperliquid.js';
import { enqueueLoadingMessage } from '#/helpers/enqueueMessage.js';
import { tryFreeGasTransaction } from '#/helpers/freeGas/tryFreeGasTransaction.js';
import {
    captureErc20TransferBaseline,
    waitForConfirmedErc20TransferHash,
} from '#/helpers/freeGas/waitForConfirmedErc20Transfer.js';
import { invalidatePerpsQueries } from '#/helpers/invalidatePerpsQueries.js';
import { resolveEvmConnector, switchEvmConnectorChain } from '#/helpers/resolveEvmConnector.js';
import type { TransferProgressReporter } from '#/helpers/transfer/progress.js';
import { withSkipPinCodeCheck } from '#/helpers/withSkipPinCodeCheck.js';
import { useEmbeddedEvmWalletContext } from '#/hooks/useCachedWalletAddresses.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

interface Options {
    toastId: string;
    /** The Transfer page reports each phase on its own toast; without it the hook toasts as before. */
    onProgress?: TransferProgressReporter;
    onSettled?: () => void;
}

export function useDepositArbitrumUsdcToHyperliquid({ toastId, onProgress, onSettled }: Options) {
    const { address: embeddedAddress } = useEmbeddedEvmWalletContext();
    const wagmiConfig = useConfig();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (amount: string) =>
            withSkipPinCodeCheck(async () => {
                if (!embeddedAddress) {
                    throw new Error('Embedded wallet not ready');
                }

                onProgress?.('preparing');
                const parsedValue = parseUnits(amount, ARBITRUM_USDC_DECIMALS);
                const connector = await resolveEvmConnector(embeddedAddress, PRIVY_CONNECTOR_ID);
                if (connector) {
                    await switchEvmConnectorChain(connector, ARBITRUM_CHAIN_ID);
                }

                const transferCall = {
                    abi: erc20Abi,
                    address: ARBITRUM_USDC_ADDRESS,
                    functionName: 'transfer' as const,
                    args: [HYPERLIQUID_DEPOSIT_ADDRESS, parsedValue] as const,
                    chainId: ARBITRUM_CHAIN_ID,
                };

                const { request } = await simulateContract(wagmiConfig, {
                    ...transferCall,
                    account: embeddedAddress as Address,
                });

                const publicClient = createWagmiPublicClient(ARBITRUM_CHAIN_ID, resolvePublicRpcUrl(ARBITRUM_CHAIN_ID));
                const recoveryBaseline = await captureErc20TransferBaseline({
                    client: publicClient,
                    tokenAddress: ARBITRUM_USDC_ADDRESS,
                    from: embeddedAddress as Address,
                    to: HYPERLIQUID_DEPOSIT_ADDRESS,
                });

                let txHash: Address;
                let hasShownConfirming = false;
                let freeGasResult: Awaited<ReturnType<typeof tryFreeGasTransaction>> | undefined;
                try {
                    freeGasResult = await tryFreeGasTransaction({
                        chainId: ARBITRUM_CHAIN_ID,
                        txType: FreeGasTxType.TokenTransfer,
                        from: embeddedAddress as Address,
                        to: ARBITRUM_USDC_ADDRESS,
                        data: encodeFunctionData({
                            abi: erc20Abi,
                            functionName: 'transfer',
                            args: [HYPERLIQUID_DEPOSIT_ADDRESS, parsedValue],
                        }),
                    });
                } catch (error) {
                    if (!TransactionStatusUncertainError.is(error) || !recoveryBaseline) {
                        throw error;
                    }
                    if (onProgress) onProgress('confirming');
                    else
                        enqueueLoadingMessage(<Trans>Your funds are on the way...</Trans>, {
                            toastId,
                            dismissible: true,
                        });
                    hasShownConfirming = true;

                    const recoveredHash = await waitForConfirmedErc20TransferHash({
                        client: publicClient,
                        tokenAddress: ARBITRUM_USDC_ADDRESS,
                        from: embeddedAddress as Address,
                        to: HYPERLIQUID_DEPOSIT_ADDRESS,
                        value: parsedValue,
                        baseline: recoveryBaseline,
                    });
                    if (!recoveredHash) throw error;
                    freeGasResult = { type: 'free-gas', hash: recoveredHash };
                }

                if (freeGasResult.type === 'free-gas') {
                    txHash = freeGasResult.hash as Address;
                } else {
                    let gas: bigint | undefined;
                    try {
                        const estimated = await publicClient.estimateContractGas({
                            ...transferCall,
                            account: embeddedAddress as Address,
                        });
                        gas = (estimated * 120n) / 100n;
                    } catch (error) {
                        // gas=undefined skips the insufficient-gas guard below, so the
                        // deposit can proceed without a balance check — surface the cause.
                        captureException(ExceptionId.RUNTIME_ERROR, error, {
                            handler: 'useDepositArbitrumUsdcToHyperliquid',
                            op: 'estimateContractGas',
                            chainId: ARBITRUM_CHAIN_ID,
                        });
                        gas = undefined;
                    }

                    if (gas) {
                        const [gasPrice, nativeBalance] = await Promise.all([
                            publicClient.getGasPrice(),
                            publicClient.getBalance({ address: embeddedAddress as Address }),
                        ]);
                        const fee = gas * gasPrice;
                        if (nativeBalance < fee) {
                            throw new InsufficientGasError();
                        }
                    }

                    txHash = await writeContract(wagmiConfig, {
                        ...request,
                        account: embeddedAddress as Address,
                        gas: gas ?? request.gas,
                    });
                }

                if (!hasShownConfirming) {
                    if (onProgress) onProgress('confirming');
                    else
                        enqueueLoadingMessage(<Trans>Your funds are on the way...</Trans>, {
                            toastId,
                            dismissible: true,
                        });
                }
                await waitForTransactionReceipt(wagmiConfig, {
                    hash: txHash,
                    chainId: ARBITRUM_CHAIN_ID,
                });

                await invalidatePerpsQueries(queryClient, { includeTokenBalance: true });

                return txHash;
            }),
        onSettled,
    });
}
