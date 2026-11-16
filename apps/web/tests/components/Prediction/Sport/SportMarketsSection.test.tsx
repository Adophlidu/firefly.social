/// @vitest-environment jsdom

import { PredictionPlatform } from '@dimensiondev/enums';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { SportAccountTabContext } from '#/components/Prediction/PredictionMarketsAccountTab/SportAccountTabContext.js';
import { SportMarketsSection } from '#/components/Prediction/Sport/SportMarketsSection.js';
import { MarketsAccountTabType } from '#/providers/prediction/polymarket/constants.js';
import type { BetsEventDataForUI, BetsMarketDataForUI, SportEventData } from '#/types/prediction.js';
import { SportScoreType } from '#/types/prediction.js';

const query = vi.hoisted(() => ({ values: {} as Record<string, string | null> }));

vi.mock('@lingui/react/macro', () => createLinguiMacroMock());
vi.mock('nuqs', () => ({
    parseAsString: { withOptions: () => ({}) },
    useQueryState: (key: string) => [query.values[key] ?? null, vi.fn()],
}));
vi.mock('#/components/Prediction/Sport/SportMarketGroupCard.js', () => ({
    SportMarketGroupCard: ({ section }: { section: { key: string } }) => <div data-testid={section.key} />,
}));

/** Build a BetsMarketDataForUI with required fields pre-filled; override what matters. */
function mk(overrides: Partial<BetsMarketDataForUI>): BetsMarketDataForUI {
    return {
        id: 'id',
        conditionId: 'cond',
        questionId: 'id',
        title: '',
        volume: '0',
        isResolved: true,
        isClosed: true,
        createTime: 0,
        outcomes: [],
        ...overrides,
    };
}

// Shape of the ended Polymarket event `arg-boc-new-2025-10-05` (gamma API): three closed
// moneyline-style markets with no `sportsMarketType`, so no sport tab has any market.
const event: BetsEventDataForUI = {
    id: 'arg-boc-new-2025-10-05',
    slug: 'arg-boc-new-2025-10-05',
    title: "CA Boca Juniors vs. CA Newell's Old Boys",
    endTime: 0,
    isSingleEvent: false,
    platform: PredictionPlatform.Polymarket,
    status: 'ended',
    closed: true,
    volume: '0',
    markets: [
        mk({ id: 'boc', slug: 'arg-boc-new-2025-10-05-boc', groupItemTitle: 'CA Boca Juniors' }),
        mk({ id: 'draw', slug: 'arg-boc-new-2025-10-05-draw', groupItemTitle: 'Draw' }),
        mk({ id: 'new', slug: 'arg-boc-new-2025-10-05-new', groupItemTitle: "CA Newell's Old Boys" }),
    ],
};

const sportData: SportEventData = {
    gameId: 1,
    live: false,
    ended: true,
    homeTeam: { name: 'CA Boca Juniors', abbreviation: 'boc', color: '#000' },
    awayTeam: { name: "CA Newell's Old Boys", abbreviation: 'new', color: '#f00' },
    scores: [],
    scoreType: SportScoreType.Unknown,
    isDraw: true,
};

describe('SportMarketsSection without any visible sport tab', () => {
    beforeEach(() => {
        query.values = {};
    });

    afterEach(cleanup);

    test('renders nothing instead of throwing when there are no account tabs', () => {
        const { container } = render(<SportMarketsSection event={event} sportData={sportData} />);
        expect(container.innerHTML).toBe('');
    });

    test('defaults to Positions when the user has account data', () => {
        const { getByText, getByTestId } = render(
            <SportAccountTabContext.Provider
                value={{
                    hasAccountData: true,
                    positionsNode: <div data-testid="positions" />,
                    ordersNode: <div data-testid="orders" />,
                    onAccountTabSelect: vi.fn(),
                }}
            >
                <SportMarketsSection event={event} sportData={sportData} />
            </SportAccountTabContext.Provider>,
        );
        expect(getByText('Positions')).toBeTruthy();
        expect(getByText('Open Orders')).toBeTruthy();
        expect(getByTestId('positions')).toBeTruthy();
    });

    test('shows Open Orders when the URL selects it', () => {
        query.values.tab = MarketsAccountTabType.Orders;
        const { getByTestId, queryByTestId } = render(
            <SportAccountTabContext.Provider
                value={{
                    hasAccountData: true,
                    positionsNode: <div data-testid="positions" />,
                    ordersNode: <div data-testid="orders" />,
                    onAccountTabSelect: vi.fn(),
                }}
            >
                <SportMarketsSection event={event} sportData={sportData} />
            </SportAccountTabContext.Provider>,
        );
        expect(getByTestId('orders')).toBeTruthy();
        expect(queryByTestId('positions')).toBeNull();
    });
});
