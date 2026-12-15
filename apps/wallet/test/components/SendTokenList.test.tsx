/// @vitest-environment jsdom

import { NetworkType } from '@dimensiondev/enums';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { SendTokenList } from '#/components/Send/SendTokenList.js';
import type { AggregatedSendToken } from '#/helpers/send/aggregateSendTokens.js';
import type { Token } from '#/providers/types/Transfer.js';

vi.mock('#/components/TokenIcon.js', () => ({ TokenIcon: () => null }));

i18n.load('en', {});
i18n.activate('en');

function makeToken(symbol: string, usdValue: number, amount = 1): AggregatedSendToken {
    const variant: Token = {
        chainId: 1,
        balance: String(amount),
        usdValue,
        chain: 'ethereum',
        networkType: NetworkType.Ethereum,
        custom: false,
        amount,
        decimals: 18,
        displaySymbol: symbol,
        id: `0x${symbol.toLowerCase()}`,
        isCore: false,
        isVerified: true,
        isWallet: false,
        logoUrl: '',
        name: `${symbol} Token`,
        optimizedSymbol: symbol,
        price: amount ? usdValue / amount : 0,
        price24hChange: 0,
        protocolId: '',
        rawAmount: '0',
        rawAmountHexStr: '0x0',
        symbol,
        timeAt: 0,
    };
    return {
        symbol,
        name: variant.name,
        logoUrl: '',
        networkType: NetworkType.Ethereum,
        variants: [variant],
        amount,
        usdValue,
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

async function renderList(tokens: AggregatedSendToken[], showBalances = true) {
    await act(async () => {
        root.render(
            <I18nProvider i18n={i18n}>
                <SendTokenList tokens={tokens} showBalances={showBalances} onSelect={vi.fn()} />
            </I18nProvider>,
        );
    });
}

describe('SendTokenList', () => {
    it('folds tokens below $1 behind the toggle, keeps exactly $1 visible, and formats sub-cent as <$0.01', async () => {
        const tokens = [
            makeToken('ETH', 25),
            makeToken('EXACT', 1),
            makeToken('DUST', 0.004),
            makeToken('UNPRICED', 0, 2),
            makeToken('ZERO', 0, 0),
        ];

        await renderList(tokens, true);

        expect(container.textContent).toContain('ETH');
        expect(container.textContent).toContain('EXACT');
        expect(container.textContent).not.toContain('DUST');
        expect(container.textContent).not.toContain('UNPRICED');
        expect(container.textContent).not.toContain('ZERO');

        const toggle = Array.from(container.querySelectorAll('button')).find((b) =>
            b.textContent?.includes('Show low value assets'),
        );
        expect(toggle).toBeDefined();

        await act(async () => {
            toggle?.click();
        });

        const rows = Array.from(container.querySelectorAll('button'));
        const rowText = (symbol: string) => rows.find((row) => row.textContent?.includes(symbol))?.textContent ?? '';
        expect(rowText('DUST')).toContain('<$0.01');
        expect(rowText('UNPRICED')).toContain('<$0.01');
        expect(rowText('UNPRICED')).not.toContain('$0 ');
        expect(rowText('ZERO')).toContain('$0');
        expect(rowText('ZERO')).not.toContain('<$0.01');
        expect(container.textContent).toContain('Hide low value assets');
    });

    it('never folds or renders balances for whitelisted accounts (showBalances=false)', async () => {
        const tokens = [makeToken('USDC', 0, 0), makeToken('ETH', 0, 0)];

        await renderList(tokens, false);

        expect(container.textContent).toContain('USDC');
        expect(container.textContent).toContain('ETH');
        expect(container.textContent).not.toContain('Show low value assets');
        expect(container.textContent).not.toContain('$0');
    });
});
