import { rightShift } from '@dimensiondev/web3/numbers';
import BigNumber from 'bignumber.js';

import { validateStockIntentContext } from '#/helpers/swap/signStockIntent.js';
import { isSameSwapChain } from '#/helpers/swap/swapPairPolicy.js';
import type { SwapEndpoint } from '#/providers/swap/swapEndpoint.js';
import type { StockIntentSignData, StockQuote, SwapToken, SwapTransaction } from '#/providers/swap/types.js';

export type StockSwapExecution =
    | {
          kind: 'intent';
          orderUid: string;
          quote: StockQuote;
      }
    | {
          kind: 'transaction';
          tx: SwapTransaction;
          quote: StockQuote;
      };

interface CreateStockSwapExecutionParams {
    endpoint: SwapEndpoint;
    fromToken: SwapToken;
    toToken: SwapToken;
    amount: string;
    chainId: number;
    walletAddress: string;
    recipientAddress?: string;
    slippagePercent: string;
    signIntent: (signData: StockIntentSignData) => Promise<string>;
}

function removeBackendFeeEstimates(tx: SwapTransaction): SwapTransaction {
    return {
        to: tx.to,
        data: tx.data,
        value: tx.value,
        from: tx.from,
        minReceiveAmount: tx.minReceiveAmount,
    };
}

// Slippage protection is enforced by the backend-built order itself (the
// transaction's minReceiveAmount, or the intent's signed toTokenAmount); the
// client does not cross-check quotes against the reviewed snapshot, matching
// the iOS implementation. Stock prices tick every few seconds, so any
// client-side output comparison across sequential quotes fails spuriously.
export async function createStockSwapExecution({
    endpoint,
    fromToken,
    toToken,
    amount,
    chainId,
    walletAddress,
    recipientAddress,
    slippagePercent,
    signIntent,
}: CreateStockSwapExecutionParams): Promise<StockSwapExecution> {
    if (!isSameSwapChain(fromToken.chainId, chainId) || !isSameSwapChain(toToken.chainId, chainId)) {
        throw new Error('Stock swap token chain does not match the selected chain');
    }
    const isSolana = isSameSwapChain(chainId, 101);

    // Quote first: `/stock/swap` needs an EIP-712 signature only when the
    // fresh quote is INTENT mode, and the backend binds the signature to that
    // quote's signData.
    const quote = await endpoint.getStockQuote({
        fromTokenAddress: fromToken.address,
        toTokenAddress: toToken.address,
        amount,
        chainId,
        fromDecimals: fromToken.decimals,
        userWalletAddress: walletAddress,
        swapReceiverAddress: recipientAddress,
        slippagePercent,
    });
    if (!quote) throw new Error('No liquidity route found');

    const isIntent = quote.mode?.toUpperCase() === 'INTENT';
    let signature: string | undefined;
    if (isIntent) {
        if (isSolana) throw new Error('Stock intent is not supported on Solana');
        if (!quote.quoteId || !quote.signData) throw new Error('Invalid stock intent quote');
        const fromTokenAmount = rightShift(amount, fromToken.decimals).toFixed(0, BigNumber.ROUND_DOWN);
        const quotedToTokenAmount =
            quote.rawToAmount ?? rightShift(quote.toAmount, quote.toToken.decimals).toFixed(0, BigNumber.ROUND_DOWN);
        validateStockIntentContext(quote.signData, {
            chainId,
            walletAddress,
            receiverAddress: recipientAddress ?? walletAddress,
            fromTokenAddress: fromToken.address,
            toTokenAddress: toToken.address,
            fromTokenAmount,
            quotedToTokenAmount,
            minimumToTokenAmount: quote.rawMinReceived ?? quotedToTokenAmount,
        });
        signature = await signIntent(quote.signData);
    }

    const result = await endpoint.createStockOrder({
        fromTokenAddress: fromToken.address,
        toTokenAddress: toToken.address,
        amount,
        chainId,
        fromDecimals: fromToken.decimals,
        userWalletAddress: walletAddress,
        // Adaptive OKX slippage would silently replace the user's fixed setting.
        autoSlippage: false,
        slippagePercent,
        swapReceiverAddress: recipientAddress,
        signature,
        quoteId: isIntent ? quote.quoteId : undefined,
        signData: isIntent ? quote.signData : undefined,
    });
    if (!result) throw new Error('Failed to create stock swap order');

    if (result.orderUid) {
        if (!isIntent) throw new Error('Unexpected stock intent order result');
        return { kind: 'intent', orderUid: result.orderUid, quote: result.routerResult };
    }
    if (result.tx?.to && result.tx.data) {
        if (isIntent) throw new Error('Missing stock intent order UID');
        return {
            kind: 'transaction',
            tx: removeBackendFeeEstimates(result.tx),
            quote: result.routerResult,
        };
    }

    throw new Error('Invalid stock swap transaction data');
}
