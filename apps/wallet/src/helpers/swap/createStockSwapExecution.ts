import { rightShift } from '@dimensiondev/web3/numbers';
import { isNativeTokenAddress, isSameAddress } from '@dimensiondev/web3/utils';
import BigNumber from 'bignumber.js';
import { decodeFunctionData, type Hex, parseAbi } from 'viem';

import { validateStockIntentContext } from '#/helpers/swap/signStockIntent.js';
import { isSameSwapChain, isSameSwapToken, normalizeSwapTokenAddress } from '#/helpers/swap/swapPairPolicy.js';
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
    reviewedQuote: StockQuote;
    autoSlippage: boolean;
    slippagePercent: string;
    signIntent: (signData: StockIntentSignData) => Promise<string>;
}

// OKX DEX router deployments from its smart-contract reference. Keep both the
// observed stock router and current router during contract rotations.
const TRUSTED_STOCK_ROUTERS: Readonly<Record<number, ReadonlySet<string>>> = {
    1: new Set(['0x28b1dc1a5e3699a428bc51d234dfab7c9cb2a183', '0x8feab81d36e7576107d5de0758c1b839be31b4f6']),
    56: new Set(['0x62ccef0b4545166f721caa9fee13c1d3767e27dc', '0x5994814f2c4040b863a0125a45de152a8c2a4dec']),
    4663: new Set(['0xe58b3089df6667fbf99b75595a1671baf6797d6d', '0x6e2a35a7ad683cf634d91492d73bb7ff774c6919']),
    42161: new Set(['0x7cf6b330b437e9fb432b1400de17b03357cf049a', '0x09f94b5fc68e227c323a6fbae3bd98c97fd8c849']),
};
const CLASSIC_STOCK_ROUTER_ABI = parseAbi([
    'function dagSwapTo(uint256 orderId, address receiver, (uint256 fromToken, address toToken, uint256 fromTokenAmount, uint256 minReturnAmount, uint256 deadLine) baseRequest, (address[] mixAdapters, address[] assetTo, uint256[] rawData, bytes[] extraData, uint256 fromToken)[] batches)',
]);
const MAXIMUM_CLASSIC_TRANSACTION_TTL_SECONDS = 7_200n;

function assertQuoteTokenMatchesSelection(selectedToken: SwapToken, quotedToken: SwapToken) {
    const addressMatches = isNativeTokenAddress(selectedToken.address)
        ? normalizeSwapTokenAddress(selectedToken.chainId, selectedToken.address) ===
          normalizeSwapTokenAddress(quotedToken.chainId, quotedToken.address)
        : isSameSwapToken(selectedToken, quotedToken);
    if (!addressMatches || !isSameSwapChain(selectedToken.chainId, quotedToken.chainId)) {
        throw new Error('Stock quote token does not match the swap');
    }
    if (selectedToken.decimals !== quotedToken.decimals) {
        throw new Error('Stock quote token does not match the swap');
    }
}

function assertStockQuoteMatchesSwap(
    quote: StockQuote,
    fromToken: SwapToken,
    toToken: SwapToken,
    fromTokenAmount: string,
) {
    assertQuoteTokenMatchesSelection(fromToken, quote.fromToken);
    assertQuoteTokenMatchesSelection(toToken, quote.toToken);
    if (quote.rawFromAmount !== fromTokenAmount) {
        throw new Error('Stock quote amount does not match the swap');
    }
}

function assertReviewedQuoteMatchesSwap(
    quote: StockQuote,
    fromToken: SwapToken,
    toToken: SwapToken,
    fromTokenAmount: string,
    receiverAddress: string,
) {
    assertStockQuoteMatchesSwap(quote, fromToken, toToken, fromTokenAmount);
    if (!quote.receiverAddress || !isSameAddress(quote.receiverAddress, receiverAddress)) {
        throw new Error('Reviewed stock quote receiver does not match the swap');
    }
}

function parseStockInteger(value: string | undefined, field: string): bigint {
    try {
        if (value === undefined) throw new Error();
        const parsed = BigInt(value);
        if (parsed < 0n) throw new Error();
        return parsed;
    } catch {
        throw new Error(`Invalid stock swap ${field}`);
    }
}

function assertClassicOutputMatchesQuote(tx: SwapTransaction, resultQuote: StockQuote, displayQuote: StockQuote) {
    const displayMinimum = parseStockInteger(displayQuote.rawMinReceived, 'reviewed minimum output');
    const resultOutput = parseStockInteger(resultQuote.rawToAmount, 'result output');
    if (resultOutput < displayMinimum) {
        throw new Error('Stock swap output is below the reviewed minimum');
    }

    const transactionMinimum = parseStockInteger(tx.minReceiveAmount, 'transaction minimum output');
    if (transactionMinimum < displayMinimum || transactionMinimum > resultOutput) {
        throw new Error('Stock swap transaction minimum output does not match the quote');
    }
}

function assertSolanaOutputMatchesQuote(resultQuote: StockQuote, displayQuote: StockQuote) {
    const displayMinimum = parseStockInteger(displayQuote.rawMinReceived, 'reviewed minimum output');
    const resultOutput = parseStockInteger(resultQuote.rawToAmount, 'result output');
    if (resultOutput < displayMinimum) {
        throw new Error('Stock swap output is below the reviewed minimum');
    }

    const resultMinimum = parseStockInteger(resultQuote.rawMinReceived, 'result minimum output');
    if (resultMinimum < displayMinimum || resultMinimum > resultOutput) {
        throw new Error('Stock swap result minimum output does not match the quote');
    }
}

function decodeClassicStockCalldata(data: string) {
    try {
        const decoded = decodeFunctionData({ abi: CLASSIC_STOCK_ROUTER_ABI, data: data as Hex });
        if (decoded.functionName !== 'dagSwapTo') throw new Error();
        return decoded.args;
    } catch {
        throw new Error('Invalid stock swap transaction calldata');
    }
}

function assertClassicEvmTransaction(
    tx: SwapTransaction,
    fromToken: SwapToken,
    toToken: SwapToken,
    chainId: number,
    walletAddress: string,
    receiverAddress: string,
    fromTokenAmount: string,
    resultQuote: StockQuote,
    displayQuote: StockQuote,
) {
    if (!TRUSTED_STOCK_ROUTERS[chainId]?.has(tx.to.toLowerCase())) {
        throw new Error('Untrusted stock swap router');
    }
    if (!tx.from || !isSameAddress(tx.from, walletAddress)) {
        throw new Error('Stock swap transaction sender does not match the wallet');
    }

    const expectedValue = isNativeTokenAddress(fromToken.address) ? BigInt(fromTokenAmount) : 0n;
    if (parseStockInteger(tx.value, 'transaction value') !== expectedValue) {
        throw new Error('Stock swap transaction value does not match the swap');
    }

    assertClassicOutputMatchesQuote(tx, resultQuote, displayQuote);
    const [, receiver, baseRequest] = decodeClassicStockCalldata(tx.data);
    if (!isSameAddress(receiver, receiverAddress)) {
        throw new Error('Stock swap calldata receiver does not match the swap');
    }
    if (baseRequest.fromToken !== BigInt(fromToken.address) || !isSameAddress(baseRequest.toToken, toToken.address)) {
        throw new Error('Stock swap calldata token does not match the swap');
    }
    if (baseRequest.fromTokenAmount !== BigInt(fromTokenAmount)) {
        throw new Error('Stock swap calldata amount does not match the swap');
    }

    const transactionMinimum = parseStockInteger(tx.minReceiveAmount, 'transaction minimum output');
    if (baseRequest.minReturnAmount !== transactionMinimum) {
        throw new Error('Stock swap calldata minimum output does not match the transaction');
    }

    const nowSeconds = BigInt(Math.floor(Date.now() / 1000));
    if (
        baseRequest.deadLine <= nowSeconds ||
        baseRequest.deadLine - nowSeconds > MAXIMUM_CLASSIC_TRANSACTION_TTL_SECONDS
    ) {
        throw new Error('Invalid stock swap calldata deadline');
    }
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

export async function createStockSwapExecution({
    endpoint,
    fromToken,
    toToken,
    amount,
    chainId,
    walletAddress,
    recipientAddress,
    reviewedQuote,
    autoSlippage,
    slippagePercent,
    signIntent,
}: CreateStockSwapExecutionParams): Promise<StockSwapExecution> {
    if (!isSameSwapChain(fromToken.chainId, chainId) || !isSameSwapChain(toToken.chainId, chainId)) {
        throw new Error('Stock swap token chain does not match the selected chain');
    }
    const isSolana = isSameSwapChain(chainId, 101);
    const fromTokenAmount = rightShift(amount, fromToken.decimals).toFixed(0, BigNumber.ROUND_DOWN);
    assertReviewedQuoteMatchesSwap(
        reviewedQuote,
        fromToken,
        toToken,
        fromTokenAmount,
        recipientAddress ?? walletAddress,
    );
    const reviewedMinimum = parseStockInteger(reviewedQuote.rawMinReceived, 'reviewed minimum output');
    if (reviewedMinimum > parseStockInteger(reviewedQuote.rawToAmount, 'reviewed output')) {
        throw new Error('Invalid stock swap reviewed minimum output');
    }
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
    assertStockQuoteMatchesSwap(quote, fromToken, toToken, fromTokenAmount);
    const freshOutput = parseStockInteger(quote.rawToAmount, 'fresh quote output');
    const freshMinimum = parseStockInteger(quote.rawMinReceived, 'fresh quote minimum output');
    if (freshMinimum > freshOutput) {
        throw new Error('Invalid stock swap fresh quote minimum output');
    }
    if (freshOutput < reviewedMinimum || freshMinimum < reviewedMinimum) {
        throw new Error('Quote changed — review again');
    }

    const isIntent = quote.mode?.toUpperCase() === 'INTENT';
    let signature: string | undefined;
    if (isIntent) {
        if (isSolana) throw new Error('Stock intent is not supported on Solana');
        if (!quote.quoteId || !quote.signData) throw new Error('Invalid stock intent quote');
        validateStockIntentContext(quote.signData, {
            chainId,
            walletAddress,
            receiverAddress: recipientAddress ?? walletAddress,
            fromTokenAddress: quote.fromToken.address,
            toTokenAddress: quote.toToken.address,
            fromTokenAmount,
            quotedToTokenAmount:
                quote.rawToAmount ??
                rightShift(quote.toAmount, quote.toToken.decimals).toFixed(0, BigNumber.ROUND_DOWN),
            minimumToTokenAmount: reviewedMinimum.toString(),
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
        autoSlippage,
        slippagePercent,
        swapReceiverAddress: recipientAddress,
        signature,
        quoteId: isIntent ? quote.quoteId : undefined,
        signData: isIntent ? quote.signData : undefined,
    });
    if (!result) throw new Error('Failed to create stock swap order');
    assertStockQuoteMatchesSwap(result.routerResult, fromToken, toToken, fromTokenAmount);

    if (result.orderUid) {
        if (!isIntent) throw new Error('Unexpected stock intent order result');
        if (parseStockInteger(result.routerResult.rawToAmount, 'result output') < reviewedMinimum) {
            throw new Error('Stock swap output is below the reviewed minimum');
        }
        return { kind: 'intent', orderUid: result.orderUid, quote: result.routerResult };
    }
    if (result.tx?.to && result.tx.data) {
        if (isIntent) throw new Error('Missing stock intent order UID');
        if (isSolana) {
            assertSolanaOutputMatchesQuote(result.routerResult, reviewedQuote);
        } else {
            assertClassicEvmTransaction(
                result.tx,
                fromToken,
                toToken,
                chainId,
                walletAddress,
                recipientAddress ?? walletAddress,
                fromTokenAmount,
                result.routerResult,
                reviewedQuote,
            );
        }
        return {
            kind: 'transaction',
            tx: removeBackendFeeEstimates(result.tx),
            quote: result.routerResult,
        };
    }

    throw new Error('Invalid stock swap transaction data');
}
