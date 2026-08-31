import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { SwapActionButton } from '#/components/SwapUI/SwapActionButton.js';
import type { SwapExecutionErrorCode } from '#/hooks/swap/useSwapExecuteCore.js';

const mocks = vi.hoisted(() => ({
    quoteError: null as string | null,
    quote: null as { toAmount: string } | null,
    fromToken: { address: '0xfrom', symbol: 'USDT', decimals: 18, chainId: 56, isStockToken: false },
    toToken: { address: '0xto', symbol: 'SPY', decimals: 18, chainId: 56, isStockToken: true },
    resolvedFromChain: 56,
}));

vi.mock('jotai', () => ({
    useAtomValue: (atom: string) => (atom === 'fromAmount' ? '1' : false),
}));
vi.mock('#/store/swap/swapState.js', () => ({
    fromAmountAtom: 'fromAmount',
    isCrossChainAtom: 'isCrossChain',
}));
vi.mock('#/hooks/swap/useResolvedSwapTokens.js', () => ({
    useResolvedSwapTokens: () => ({
        fromToken: mocks.fromToken,
        toToken: mocks.toToken,
        resolvedFromChain: mocks.resolvedFromChain,
        areTokenKindsResolved: true,
    }),
}));
vi.mock('#/hooks/swap/useSwapQuote.js', () => ({
    useSwapQuote: () => ({
        quote: mocks.quote,
        isPending: false,
        error: mocks.quoteError,
        refetch: vi.fn(),
    }),
}));
vi.mock('#/hooks/swap/useNativeTokenGasReserve.js', () => ({
    useNativeTokenGasReserve: () => ({ gasReserve: null }),
}));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useSwapContextWalletAddresses: () => ({
        evmAddress: '0xwallet',
        solanaAddress: '11111111111111111111111111111111',
        isPrivyReady: true,
    }),
}));
vi.mock('#/hooks/useGeoblock.js', () => ({
    useIsSwapBlocked: () => ({ isBlocked: false }),
}));

beforeAll(() => {
    i18n.load('en', {});
    i18n.activate('en');
});

beforeEach(() => {
    mocks.quoteError = null;
    mocks.quote = null;
    mocks.fromToken = { address: '0xfrom', symbol: 'USDT', decimals: 18, chainId: 56, isStockToken: false };
    mocks.toToken = { address: '0xto', symbol: 'SPY', decimals: 18, chainId: 56, isStockToken: true };
    mocks.resolvedFromChain = 56;
});

function renderButton(error: string) {
    mocks.quoteError = error;
    return renderToStaticMarkup(
        <I18nProvider i18n={i18n}>
            <SwapActionButton onClick={() => undefined} fromBalance="10" isBalanceLoading={false} />
        </I18nProvider>,
    );
}

function renderExecutionError(errorCode: SwapExecutionErrorCode) {
    mocks.quoteError = null;
    return renderToStaticMarkup(
        <I18nProvider i18n={i18n}>
            <SwapActionButton
                onClick={() => undefined}
                fromBalance="10"
                isBalanceLoading={false}
                executionErrorCode={errorCode}
            />
        </I18nProvider>,
    );
}

describe('SwapActionButton quote errors', () => {
    it('shows a concise stock minimum amount instead of classifying it as unsupported', () => {
        const html = renderButton('Enter at least $15 to swap tokenized stocks.');

        expect(html).toContain('Enter at least $15');
        expect(html).not.toContain('to swap tokenized stocks');
        expect(html).not.toContain('Not supported for Tokenized Stocks');
    });

    it('keeps the explicit stock network error', () => {
        const html = renderButton('Not supported for Tokenized Stocks');

        expect(html).toContain('Not supported for Tokenized Stocks');
    });

    it('asks for another review when the execution quote changed', () => {
        const html = renderExecutionError('QUOTE_CHANGED' as SwapExecutionErrorCode);

        expect(html).toContain('Quote Updated — Review Again');
        expect(html).not.toContain('Quote Expired');
    });

    it('allows a quoted Solana stock pair to proceed to review', () => {
        mocks.fromToken = { ...mocks.fromToken, chainId: 501 };
        mocks.toToken = { ...mocks.toToken, chainId: 501 };
        mocks.resolvedFromChain = 501;
        mocks.quote = { toAmount: '2' };

        const html = renderToStaticMarkup(
            <I18nProvider i18n={i18n}>
                <SwapActionButton onClick={() => undefined} fromBalance="10" isBalanceLoading={false} />
            </I18nProvider>,
        );

        expect(html).toContain('Swap');
        expect(html).not.toContain('Choose a supported network');
        expect(html).not.toContain('Not supported for Tokenized Stocks');
    });
});
