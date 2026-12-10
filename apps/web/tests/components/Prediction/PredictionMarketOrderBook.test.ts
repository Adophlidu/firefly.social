// @vitest-environment jsdom

import { PredictionPlatform } from '@dimensiondev/enums';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PassthroughComponent } from '@tests/fixtures/components.js';
import { createTestQueryClient } from '@tests/fixtures/queryClient.js';

import { PredictionMarketOrderBook } from '#/components/Prediction/PredictionMarketOrderBook/index.js';
import type { BetsMarketDataForUI } from '#/types/prediction.js';

const { wsSubscribers, getBetsMarketOrderBookMock } = vi.hoisted(() => ({
    wsSubscribers: new Map<string, (message?: unknown) => void>(),
    getBetsMarketOrderBookMock: vi.fn(),
}));

vi.mock('@dimensiondev/polymarket/MarketsWebSocketProvider', () => ({
    MarketsWebSocketProvider: class {
        subscribeToMarket(assetsIds: string[], callback: (message?: unknown) => void) {
            const key = assetsIds[0] ?? '';
            wsSubscribers.set(key, callback);
            return () => {
                if (wsSubscribers.get(key) === callback) wsSubscribers.delete(key);
            };
        }

        close() {}
    },
}));

vi.mock('#/providers/prediction/getBetsMarketOrderBook.js', async (importOriginal) => {
    const actual = await importOriginal<typeof import('#/providers/prediction/getBetsMarketOrderBook.js')>();
    return {
        ...actual,
        getBetsMarketOrderBook: getBetsMarketOrderBookMock,
    };
});

vi.mock('#/helpers/openPredictionPage.js', () => ({
    openPredictionPage: vi.fn(),
}));

vi.mock('@dimensiondev/ui/Tooltip', () => ({ Tooltip: PassthroughComponent }));

const YES_TOKEN_ID = 'token-yes';
const NO_TOKEN_ID = 'token-no';

const BINARY_MARKET: BetsMarketDataForUI = {
    id: 'market-1',
    conditionId: 'cond-1',
    questionId: 'q-1',
    title: 'Alexandria Ocasio-Cortez',
    slug: 'will-aoc-win',
    volume: '17280000',
    isResolved: false,
    isClosed: false,
    createTime: 0,
    outcomes: [
        { id: YES_TOKEN_ID, label: 'Yes', price: '0.012' },
        { id: NO_TOKEN_ID, label: 'No', price: '0.988' },
    ],
};

function renderOrderBook() {
    const queryClient = createTestQueryClient();
    const utils = render(
        createElement(
            QueryClientProvider,
            { client: queryClient },
            createElement(PredictionMarketOrderBook, {
                market: BINARY_MARKET,
                platform: PredictionPlatform.Polymarket,
            }),
        ),
    );
    return { ...utils, queryClient };
}

beforeEach(() => {
    wsSubscribers.clear();
    getBetsMarketOrderBookMock.mockReset();
    HTMLElement.prototype.scrollIntoView = vi.fn();

    getBetsMarketOrderBookMock.mockImplementation(
        async (_platform: PredictionPlatform, { outcomeId }: { outcomeId: string }) => {
            if (outcomeId === YES_TOKEN_ID) {
                return {
                    asks: [{ price: 0.014, size: 100 }],
                    bids: [{ price: 0.01, size: 100 }],
                    lastPrice: 0.012,
                    spreads: 0.002,
                    showSpreadSetting: true,
                };
            }
            return {
                asks: [{ price: 0.99, size: 100 }],
                bids: [{ price: 0.986, size: 100 }],
                lastPrice: 0.987,
                spreads: 0.002,
                showSpreadSetting: true,
            };
        },
    );
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('PredictionMarketOrderBook', () => {
    it('keeps per-token lastPrice when a Trade Yes WS book carries a No-side last_trade_price', async () => {
        const { queryClient } = renderOrderBook();

        await waitFor(() => {
            expect(screen.getByText('Trade Yes')).not.toBeNull();
            expect(screen.getByText('Last: 1.2¢')).not.toBeNull();
        });

        // Polymarket's WS book.last_trade_price is market-level: when the latest fill happened on
        // the No token at 98.8c, even a Yes-only subscription delivers last_trade_price="0.988".
        act(() => {
            wsSubscribers.get(YES_TOKEN_ID)?.([
                {
                    event_type: 'book',
                    asset_id: YES_TOKEN_ID,
                    market: BINARY_MARKET.conditionId,
                    asks: [{ price: '0.013', size: '50' }],
                    bids: [{ price: '0.011', size: '60' }],
                    hash: 'h1',
                    last_trade_price: '0.988',
                    timestamp: '1',
                },
            ]);
        });

        // Live WS asks/bids update the ladder, while Last stays on the Yes token's polled price.
        expect(screen.getByText('1.3¢')).not.toBeNull();
        expect(screen.getByText('1.1¢')).not.toBeNull();
        expect(screen.getByText('Last: 1.2¢')).not.toBeNull();
        expect(screen.queryByText('Last: 98.8¢')).toBeNull();

        queryClient.clear();
    });

    it('keeps per-token lastPrice when a Trade No WS book carries a Yes-side last_trade_price', async () => {
        const { queryClient } = renderOrderBook();

        await waitFor(() => {
            expect(screen.getByText('Last: 1.2¢')).not.toBeNull();
        });

        fireEvent.click(screen.getByRole('button', { name: 'Toggle trade view' }));

        await waitFor(() => {
            expect(screen.getByText('Trade No')).not.toBeNull();
            expect(screen.getByText('Last: 98.7¢')).not.toBeNull();
        });

        act(() => {
            wsSubscribers.get(NO_TOKEN_ID)?.([
                {
                    event_type: 'book',
                    asset_id: NO_TOKEN_ID,
                    market: BINARY_MARKET.conditionId,
                    asks: [{ price: '0.989', size: '60' }],
                    bids: [{ price: '0.987', size: '50' }],
                    hash: 'h2',
                    last_trade_price: '0.012',
                    timestamp: '2',
                },
            ]);
        });

        expect(screen.getByText('98.9¢')).not.toBeNull();
        expect(screen.getByText('Last: 98.7¢')).not.toBeNull();
        expect(screen.queryByText('Last: 1.2¢')).toBeNull();

        queryClient.clear();
    });

    it('ignores WS book snapshots whose asset_id does not match the selected outcome', async () => {
        const { queryClient } = renderOrderBook();

        await waitFor(() => {
            expect(screen.getByText('1.4¢')).not.toBeNull();
        });

        act(() => {
            wsSubscribers.get(YES_TOKEN_ID)?.([
                {
                    event_type: 'book',
                    asset_id: NO_TOKEN_ID,
                    market: BINARY_MARKET.conditionId,
                    asks: [{ price: '0.888', size: '50' }],
                    bids: [{ price: '0.880', size: '60' }],
                    hash: 'h3',
                    last_trade_price: '0.885',
                    timestamp: '3',
                },
            ]);
        });

        expect(screen.getByText('1.4¢')).not.toBeNull();
        expect(screen.queryByText('88.8¢')).toBeNull();

        queryClient.clear();
    });
});
