/// @vitest-environment jsdom

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { useExpandableTokens, type ExpandableToken } from '#/hooks/useExpandableTokens.js';

function createToken(symbol: string, usdValue: number): ExpandableToken {
    return { chainId: 1, usdValue, name: symbol, symbol };
}

type HookResult = ReturnType<typeof useExpandableTokens<ExpandableToken>>;
let currentResult: HookResult | undefined;
let root: Root;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function Harness({
    tokens,
    options,
}: {
    tokens: ExpandableToken[];
    options?: {
        chainId?: number;
        keyword?: string;
    };
}) {
    currentResult = useExpandableTokens(tokens, options);
    return null;
}

async function renderHook(
    tokens: ExpandableToken[],
    options?: {
        chainId?: number;
        keyword?: string;
    },
) {
    await act(async () => {
        root.render(createElement(Harness, { tokens, options }));
    });
}

async function toggleShowSmall() {
    await act(async () => {
        currentResult?.setShowSmall(true);
    });
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    root = createRoot(document.createElement('div'));
});

afterEach(() => {
    act(() => root.unmount());
    currentResult = undefined;
});

describe('useExpandableTokens', () => {
    it('shows only high value tokens while collapsed and everything once toggled', async () => {
        await renderHook([createToken('BTC', 100), createToken('DUST', 0.5), createToken('ZERO', 0)]);

        expect(currentResult?.canExpand).toBe(true);
        expect(currentResult?.showSmall).toBe(false);
        expect(currentResult?.tokens.map((token) => token.symbol)).toEqual(['BTC']);

        await toggleShowSmall();

        expect(currentResult?.showSmall).toBe(true);
        expect(currentResult?.tokens.map((token) => token.symbol)).toEqual(['BTC', 'DUST', 'ZERO']);
    });

    it('keeps a token worth exactly 1 USD in the visible bucket', async () => {
        await renderHook([createToken('ONE', 1), createToken('DUST', 0.5)]);

        expect(currentResult?.canExpand).toBe(true);
        expect(currentResult?.tokens.map((token) => token.symbol)).toEqual(['ONE']);
    });

    it('folds low value tokens even when nothing reaches the 1 USD threshold', async () => {
        await renderHook([createToken('DUST', 0.5), createToken('ZERO', 0)]);

        expect(currentResult?.canExpand).toBe(true);
        expect(currentResult?.showSmall).toBe(false);
        expect(currentResult?.tokens).toEqual([]);

        await toggleShowSmall();

        expect(currentResult?.showSmall).toBe(true);
        expect(currentResult?.tokens.map((token) => token.symbol)).toEqual(['DUST', 'ZERO']);
    });

    it('disables expansion when the list is empty or every token is at least 1 USD', async () => {
        await renderHook([]);
        expect(currentResult?.canExpand).toBe(false);
        expect(currentResult?.tokens).toEqual([]);

        await renderHook([createToken('BTC', 100), createToken('ONE', 1)]);
        expect(currentResult?.canExpand).toBe(false);
        expect(currentResult?.tokens.map((token) => token.symbol)).toEqual(['BTC', 'ONE']);
    });

    it('keeps matching low value tokens visible when filtering by keyword or chainId', async () => {
        await renderHook([createToken('DUST', 0.5)], { keyword: 'dust' });
        expect(currentResult?.canExpand).toBe(false);
        expect(currentResult?.tokens.map((token) => token.symbol)).toEqual(['DUST']);

        await renderHook([createToken('DUST', 0.5)], { chainId: 1 });
        expect(currentResult?.canExpand).toBe(false);
        expect(currentResult?.tokens.map((token) => token.symbol)).toEqual(['DUST']);
    });

    it('sorts the visible tokens by descending USD value', async () => {
        await renderHook([createToken('LOW', 2), createToken('HIGH', 50), createToken('DUST', 0.1)]);

        expect(currentResult?.tokens.map((token) => token.symbol)).toEqual(['HIGH', 'LOW']);
    });
});
