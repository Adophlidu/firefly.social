import { createWagmiPublicClient } from '@dimensiondev/web3/actions/createWagmiPublicClient';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { SOL_NATIVE_TOKEN_ADDRESS } from '@dimensiondev/web3/constants';
import { isLessThan, minus } from '@dimensiondev/web3/numbers';
import { isSupportedStablecoin } from '@dimensiondev/web3/utils/isSupportedStablecoin';
import { isNativeTokenAddress } from '@dimensiondev/web3/utils/isZeroAddress';
import { resolvePublicRpcUrl } from '@dimensiondev/web3/utils/resolvePublicRpcUrl';
import { useQuery } from '@tanstack/react-query';
import { type Address, type Hex, parseUnits } from 'viem';

import { checkFreeGasEligibility } from '#/helpers/freeGas/checkFreeGasEligibility.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { useTokenBalance } from '#/hooks/useTokenBalance.js';
import type { CrossChainQuote, SwapQuote, SwapToken } from '#/providers/swap/types.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

interface Options {
    depositToken: SwapToken | null;
    amount: string;
    quote?: CrossChainQuote | SwapQuote | null;
    freeGasTxType?: FreeGasTxType;
}

const defaultSolanaFee = 0.000013;

export function useCheckGasForDeposit({
    depositToken,
    amount,
    quote,
    freeGasTxType = FreeGasTxType.PolymarketDeposit,
}: Options) {
    const { evmAddress, solanaAddress } = useEmbeddedWalletAddresses();

    const isSolana = depositToken ? isSolanaChain(depositToken.chainId) : false;
    const isNativeToken = !depositToken ? false : isNativeTokenAddress(depositToken.address);
    const walletAddress = !depositToken ? null : isSolana ? solanaAddress : evmAddress;
    const { data: nativeToken, isLoading: isNativeBalanceLoading } = useTokenBalance({
        walletAddress: isSolana ? walletAddress : null,
        address: SOL_NATIVE_TOKEN_ADDRESS,
        chainId: depositToken?.chainId,
        refetchInterval: 1000 * 60, // 60 seconds
    });
    const {
        data: feeInfo,
        error,
        isLoading: isEstimatingGas,
    } = useQuery({
        queryKey: [
            'deposit-gas',
            depositToken?.chainId,
            quote?.tx?.to,
            quote?.tx?.data,
            quote?.tx?.value,
            walletAddress,
        ],
        staleTime: 1000 * 60, // 60 seconds
        refetchInterval: 1000 * 60, // 60 seconds
        retry: 0,
        enabled: !!depositToken && !!walletAddress && !isSolana && !!quote?.tx,
        queryFn: async () => {
            if (!depositToken || !walletAddress || isSolana || !quote?.tx) return null;

            const client = createWagmiPublicClient(depositToken.chainId, resolvePublicRpcUrl(depositToken.chainId));
            const value = BigInt(quote.tx.value || '0');
            const [gas, gasPrice, nativeBalanceWei] = await Promise.all([
                // Unknown fees must not block a deposit based on a fallback gas limit.
                client
                    .estimateGas({
                        to: quote.tx.to as Address,
                        data: quote.tx.data as Hex,
                        value,
                        account: walletAddress as Address,
                    })
                    .catch((err: unknown) => {
                        console.warn('Deposit gas estimation failed', err);
                        return null;
                    }),
                client.getGasPrice(),
                client.getBalance({ address: walletAddress as Address }),
            ]);
            if (gas === null) return null; // fee unknown → treat as not-insufficient

            return { nativeBalanceWei, feeWei: ((gas * 120n) / 100n) * gasPrice, valueWei: value };
        },
    });

    const nativeAmountWei =
        !isSolana && isNativeToken && depositToken ? parseUnits(amount || '0', depositToken.decimals) : 0n;
    const transactionValueWei = feeInfo?.valueWei ?? 0n;
    const requiredValueWei = nativeAmountWei > transactionValueWei ? nativeAmountWei : transactionValueWei;
    const isInsufficient = isSolana
        ? !!nativeToken && isLessThan(minus(nativeToken.balance ?? '0', isNativeToken ? amount : 0), defaultSolanaFee)
        : !!feeInfo && !error && feeInfo.nativeBalanceWei < feeInfo.feeWei + requiredValueWei;

    const { data: isFreeGasEligible, isLoading: isFreeGasCheckLoading } = useQuery({
        queryKey: [
            'deposit-free-gas-check',
            depositToken?.chainId,
            depositToken?.address,
            quote?.tx?.to,
            walletAddress,
            freeGasTxType,
        ],
        enabled: isInsufficient && !!depositToken && !!quote?.tx?.to,
        staleTime: 1000 * 60,
        refetchInterval: 1000 * 60,
        retry: 0,
        queryFn: async () => {
            if (!depositToken || !quote?.tx?.to) return false;
            if (
                freeGasTxType === FreeGasTxType.TokenTransfer &&
                !isSupportedStablecoin(depositToken.chainId, depositToken.address)
            ) {
                return false;
            }
            return checkFreeGasEligibility({
                chainId: depositToken.chainId,
                txType: freeGasTxType,
                to: quote.tx.to,
            });
        },
    });

    return {
        isLoading: (isSolana ? isNativeBalanceLoading : isEstimatingGas) || (isInsufficient && isFreeGasCheckLoading),
        isInsufficientGas: isInsufficient && isFreeGasEligible === false,
    };
}
