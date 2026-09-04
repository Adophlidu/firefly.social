/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type HTMLAttributes, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { SearchableRWATokenItem } from '#/components/Search/SearchableRWATokenItem.js';
import type { RWAToken } from '#/providers/types/Firefly.js';

vi.mock('#/components/Link.js', () => ({
    Link: ({ children, href, ...props }: HTMLAttributes<HTMLAnchorElement> & { children: ReactNode; href: string }) =>
        createElement('a', { ...props, href }, children),
}));
vi.mock('@dimensiondev/ui/TokenIcon', () => ({
    TokenIcon: () => createElement('span', { 'data-testid': 'token-icon' }),
}));
vi.mock('#/components/Image.js', () => ({
    Image: ({ alt }: { alt: string }) => createElement('img', { alt }),
}));

afterEach(cleanup);

describe('SearchableRWATokenItem', () => {
    test('renders the stock metadata and price from the search result', () => {
        const token: RWAToken = {
            id: 1,
            chain_index: '56',
            chain_id: 56,
            token_contract_address: '0x1111111111111111111111111111111111111111',
            token_symbol: 'AAPL',
            token_name: 'Apple Tokenized Stock',
            stock_code: 'AAPL',
            issuer: 'Robinhood',
            logo_url: 'https://example.com/aapl.png',
            issue_logo_url: 'https://example.com/robinhood.png',
            decimal: '18',
            price: '230.72',
            market_cap: '36100',
            price_change_24h: '1.82',
        };

        render(createElement(SearchableRWATokenItem, { token }));

        expect(screen.getByRole('link').getAttribute('href')).toBe(
            '/token/dex/56/0x1111111111111111111111111111111111111111',
        );
        expect(screen.getByText('Apple Tokenized Stock')).toBeTruthy();
        expect(screen.getByText('AAPL')).toBeTruthy();
        expect(screen.getByText('Robinhood')).toBeTruthy();
        expect(screen.getByRole('img', { name: 'Robinhood' })).toBeTruthy();
        expect(screen.getByText('$36.1K MC')).toBeTruthy();
        expect(screen.getByText('$230.72')).toBeTruthy();
        expect(screen.getByText('↑1.82%')).toBeTruthy();
    });

    test.each([undefined, '0'])('omits an unavailable market cap for %s', (marketCap) => {
        const token: RWAToken = {
            id: 2,
            chain_id: 1,
            token_contract_address: '0x2222222222222222222222222222222222222222',
            token_symbol: 'MSFT',
            token_name: 'Microsoft Tokenized Stock',
            market_cap: marketCap,
            price: '0',
            price_change_24h: '0',
        };

        render(createElement(SearchableRWATokenItem, { token }));

        expect(screen.queryByText(/MC$/)).toBeNull();
        expect(screen.getByText('$0')).toBeTruthy();
        expect(screen.getByText('0.00%')).toBeTruthy();
    });

    test('renders placeholders when price and price change are missing', () => {
        const token: RWAToken = {
            id: 4,
            chain_id: 1,
            token_contract_address: '0x4444444444444444444444444444444444444444',
            token_symbol: 'TSLA',
            token_name: 'Tesla Tokenized Stock',
        };

        render(createElement(SearchableRWATokenItem, { token }));

        expect(screen.getAllByText('--')).toHaveLength(2);
    });
});
