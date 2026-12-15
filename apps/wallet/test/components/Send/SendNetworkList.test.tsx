/// @vitest-environment jsdom

import { NetworkType } from '@dimensiondev/enums';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { SendNetworkList } from '#/components/Send/SendNetworkList.js';
import type { Token } from '#/providers/types/Transfer.js';

vi.mock('#/components/ChainIcon.js', () => ({ ChainIcon: () => null }));

i18n.load('en', {});
i18n.activate('en');

function makeVariant(chainId: number, chain: string, amount: number, usdValue: number): Token {
    return {
        chainId,
        chain,
        balance: String(amount),
        usdValue,
        networkType: NetworkType.Ethereum,
        custom: false,
        amount,
        decimals: 6,
        displaySymbol: 'USDC',
        id: `0x${chainId}`,
        isCore: false,
        isVerified: true,
        isWallet: false,
        logoUrl: '',
        name: 'USD Coin',
        optimizedSymbol: 'USDC',
        price: amount ? usdValue / amount : 0,
        price24hChange: 0,
        protocolId: '',
        rawAmount: '0',
        rawAmountHexStr: '0x0',
        symbol: 'USDC',
        timeAt: 0,
    };
}

const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
});

afterEach(() => {
    act(() => root.unmount());
    container.remove();
});

describe('SendNetworkList USD formatting', () => {
    it('renders sub-cent and zero-price positive variants as <$0.01 and keeps zero holdings as $0', async () => {
        const variants = [
            makeVariant(137, 'polygon', 0.777521, 0.777521),
            makeVariant(1, 'ethereum', 0.0005, 0.0005),
            makeVariant(56, 'bsc', 2, 0),
            makeVariant(8453, 'base', 0, 0),
        ];

        await act(async () => {
            root.render(
                <I18nProvider i18n={i18n}>
                    <SendNetworkList variants={variants} showBalances onSelect={vi.fn()} />
                </I18nProvider>,
            );
        });

        const rows = Array.from(container.querySelectorAll('button')).map((row) => row.textContent ?? '');
        expect(rows[0]).toContain('$0.77');
        expect(rows[1]).toContain('<$0.01');
        expect(rows[2]).toContain('<$0.01');
        expect(rows[3]).toContain('$0');
        expect(rows[3]).not.toContain('<$0.01');
    });
});
