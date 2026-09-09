/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { PerpsOrderBook } from '#/components/Perps/PerpsOrderBook.js';

vi.mock('@dimensiondev/assets/arrow-down.svg', () => ({ default: () => null }));
vi.mock('@lingui/react/macro', () => createLinguiMacroMock());
vi.mock('#/components/Perps/usePerpsOrderBook.js', () => ({
    usePerpsOrderBook: () => ({
        book: { coin: 'BTC' },
        levels: {
            asks: [{ px: '65123.5', sz: '0.25' }],
            bids: [{ px: '65120.0', sz: '0.5' }],
        },
        isLoading: false,
        error: null,
    }),
}));

afterEach(cleanup);

describe('Perpetuals order book interactions', () => {
    it('selects the raw ask and bid prices with their corresponding sides', () => {
        const onSelectPrice = vi.fn();
        render(
            createElement(PerpsOrderBook, {
                coin: 'BTC',
                szDecimals: 5,
                onBuy: vi.fn(),
                onSell: vi.fn(),
                onSelectPrice,
            }),
        );

        fireEvent.click(screen.getByRole('button', { name: /^Buy at / }));
        fireEvent.click(screen.getByRole('button', { name: /^Sell at / }));

        expect(onSelectPrice).toHaveBeenNthCalledWith(1, '65123.5', 'ask');
        expect(onSelectPrice).toHaveBeenNthCalledWith(2, '65120.0', 'bid');
    });

    it('expands depth from the left and centers the spread summary', () => {
        render(
            createElement(PerpsOrderBook, {
                coin: 'BTC',
                szDecimals: 5,
                onBuy: vi.fn(),
                onSell: vi.fn(),
                onSelectPrice: vi.fn(),
            }),
        );

        const askDepth = screen.getByRole('button', { name: /^Buy at / }).querySelector('span[aria-hidden]');
        expect(askDepth?.className).toContain('left-0');
        expect(askDepth?.className).not.toContain('right-0');
        expect(screen.getByText('Spread').parentElement?.className).toContain('justify-center');
    });
});
