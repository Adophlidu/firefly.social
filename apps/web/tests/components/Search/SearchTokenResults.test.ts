/// @vitest-environment jsdom

import { TokenPlatformType } from '@dimensiondev/enums';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { SearchTokenResults } from '#/components/Search/SearchTokenResults.js';
import type { TokenSearchGroups } from '#/helpers/resolveTokenSearchGroups.js';

vi.mock('#/components/Search/SearchNoResultsMessage.js', () => ({
    SearchNoResultsMessage: () => createElement('span', null, 'empty'),
    SearchNoResultsDescription: () => null,
}));
vi.mock('@dimensiondev/ui/NoResultsFallback', () => ({
    NoResultsFallback: ({ message }: { message: ReactNode }) => createElement('div', null, message),
}));
vi.mock('@lingui/react/macro', () => createLinguiMacroMock());
vi.mock('#/components/Search/SearchableRWATokenItem.js', () => ({
    SearchableRWATokenItem: () => createElement('div', null, 'stock-row'),
}));
vi.mock('#/components/Search/SearchableTokenItem.js', () => ({
    SearchableTokenItem: ({ token }: { token: { symbol: string } }) => createElement('div', null, token.symbol),
}));

afterEach(cleanup);

describe('SearchTokenResults', () => {
    test('shows mutually exclusive Tokenized Stock, Coins, and Dex results', () => {
        const groups: TokenSearchGroups = {
            rwa: [
                {
                    id: 1,
                    chain_index: '56',
                    chain_id: 56,
                    token_contract_address: '0x1111111111111111111111111111111111111111',
                    token_symbol: 'AAPL',
                    token_name: 'Apple Tokenized Stock',
                    stock_code: 'AAPL',
                    decimal: '18',
                },
            ],
            coins: [
                {
                    platform_type: TokenPlatformType.Cex,
                    api_symbol: 'bitcoin',
                    id: 'bitcoin',
                    largeLogo: '',
                    name: 'Bitcoin',
                    symbol: 'BTC',
                    thumbnail: '',
                },
            ],
            dex: [
                {
                    platform_type: TokenPlatformType.Dex,
                    api_symbol: 'weth',
                    id: '0x2222222222222222222222222222222222222222',
                    chainId: 1,
                    address: '0x2222222222222222222222222222222222222222',
                    largeLogo: '',
                    name: 'Wrapped Ether',
                    symbol: 'WETH',
                    thumbnail: '',
                },
            ],
        };

        render(createElement(SearchTokenResults, { groups, searchKeyword: 'token' }));

        const stockTab = screen.getByRole('button', { name: 'Tokenized Stock' });
        const coinsTab = screen.getByRole('button', { name: 'Coins' });
        const dexTab = screen.getByRole('button', { name: 'Dex' });
        expect(stockTab.getAttribute('aria-pressed')).toBe('true');
        expect(screen.getByText('stock-row')).toBeTruthy();
        expect(screen.queryByText('BTC')).toBeNull();

        fireEvent.click(coinsTab);
        expect(stockTab.getAttribute('aria-pressed')).toBe('false');
        expect(coinsTab.getAttribute('aria-pressed')).toBe('true');
        expect(screen.getByText('BTC')).toBeTruthy();
        expect(screen.queryByText('stock-row')).toBeNull();

        fireEvent.click(dexTab);
        expect(coinsTab.getAttribute('aria-pressed')).toBe('false');
        expect(dexTab.getAttribute('aria-pressed')).toBe('true');
        expect(screen.getByText('WETH')).toBeTruthy();
        expect(screen.queryByText('BTC')).toBeNull();
    });
});
