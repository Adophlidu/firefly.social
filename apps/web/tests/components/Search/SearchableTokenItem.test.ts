/// @vitest-environment jsdom

import { TokenPlatformType } from '@dimensiondev/enums';
import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type HTMLAttributes, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { SearchableTokenItem } from '#/components/Search/SearchableTokenItem.js';
import type { TokenWithMarket } from '@dimensiondev/workers-token';

vi.mock('#/components/Link.js', () => ({
    Link: ({ children, href, ...props }: HTMLAttributes<HTMLAnchorElement> & { children: ReactNode; href: string }) =>
        createElement('a', { ...props, href }, children),
}));
vi.mock('@dimensiondev/ui/TokenIcon', () => ({
    TokenIcon: () => createElement('span', { 'data-testid': 'token-icon' }),
}));
vi.mock('@lingui/react/macro', () => ({ Trans: ({ children }: { children: ReactNode }) => children }));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@tanstack/react-query')>()),
    useQuery: () => ({ data: undefined }),
}));

afterEach(cleanup);

function createToken(overrides: Partial<TokenWithMarket> = {}): TokenWithMarket {
    return {
        api_symbol: 'mask-network',
        id: 'mask-network',
        largeLogo: '',
        name: 'Mask Network',
        symbol: 'MASK',
        thumbnail: '',
        platform_type: TokenPlatformType.Cex,
        market: {
            current_price: 1.243333,
            price_change_percentage_24h: 1.59,
            market_cap: 36_100,
        },
        ...overrides,
    };
}

describe('SearchableTokenItem', () => {
    test('renders the Coins search layout with market cap', () => {
        render(
            createElement(SearchableTokenItem, {
                token: createToken(),
                showMarketCap: true,
                showRank: false,
                showSymbolInTitle: false,
            }),
        );

        expect(screen.getByText('Mask Network')).toBeTruthy();
        expect(screen.getByText('MASK')).toBeTruthy();
        expect(screen.getByText('$36.1K MC')).toBeTruthy();
        expect(screen.getByText('$1.243333')).toBeTruthy();
        expect(screen.getByText('↑1.59%')).toBeTruthy();
    });

    test('renders the Dex address before market cap', () => {
        const address = '0x1111111111111111111111111111111111111111';
        render(
            createElement(SearchableTokenItem, {
                token: createToken({
                    id: address,
                    address,
                    chainId: 1,
                    platform_type: TokenPlatformType.Dex,
                }),
                showMarketCap: true,
                showRank: false,
                showSymbolInTitle: false,
            }),
        );

        expect(screen.getByTitle(address)).toBeTruthy();
        expect(screen.getByText('$36.1K MC')).toBeTruthy();
    });

    test('omits zero market cap and distinguishes missing change from zero percent', () => {
        const { rerender } = render(
            createElement(SearchableTokenItem, {
                token: createToken({ market: { current_price: 1, market_cap: 0 } }),
                showMarketCap: true,
                showRank: false,
                showSymbolInTitle: false,
            }),
        );

        expect(screen.queryByText(/MC$/)).toBeNull();
        expect(screen.getByText('--')).toBeTruthy();

        rerender(
            createElement(SearchableTokenItem, {
                token: createToken({
                    market: { current_price: 1, market_cap: 0, price_change_percentage_24h: 0 },
                }),
                showMarketCap: true,
                showRank: false,
                showSymbolInTitle: false,
            }),
        );

        expect(screen.getByText('0.00%')).toBeTruthy();
    });
});
