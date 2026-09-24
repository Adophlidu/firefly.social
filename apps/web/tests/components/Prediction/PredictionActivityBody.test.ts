import { PredictionPlatform } from '@dimensiondev/enums';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/ui/ClickableButton', () => ({
    ClickableButton: ({ children }: { children: React.ReactNode }) => createElement('button', null, children),
}));
vi.mock('#/components/Prediction/PredictionActivityTxType.js', () => ({ PredictionActivityTxType: () => null }));
vi.mock('#/components/Prediction/PredictionEventImage.js', () => ({ PredictionEventImage: () => null }));
vi.mock('#/components/Prediction/Sport/SportBetInfoPills.js', () => ({ SportBetInfoPills: () => null }));
vi.mock('#/components/Prediction/Sport/SportTimelineActivityCard.js', () => ({
    SportTimelineActivityCard: () => null,
}));
vi.mock('#/fonts/bedStead/index.js', () => ({ bedStead: { className: 'bedstead' } }));
vi.mock('#/helpers/openPredictionPage.js', () => ({ openPredictionPage: vi.fn() }));
vi.mock('#/hooks/useIsDarkMode.js', () => ({ useIsDarkMode: () => false }));

import { PredictionActivityBody } from '#/components/Prediction/PredictionActivityBody.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';

const WALLET = '0xe529f6f85fdda396fdf6c604ccc1d52432c0578c';

function createActivity(overrides: Partial<BetsActivity> = {}) {
    return {
        owner: WALLET,
        wallet: WALLET,
        platform: PredictionPlatform.Polymarket,
        timestamp: 1789726642,
        transactionHash: '0xc80fe3ef',
        side: 'buy',
        price: '0.78',
        size: '2.5',
        usdcSize: '1.95',
        conditionId: '',
        outcome: '',
        outcomeIndex: 0,
        ...overrides,
    } as unknown as BetsActivity;
}

function render(activity: BetsActivity) {
    return renderToStaticMarkup(createElement(PredictionActivityBody, { activity }));
}

describe('PredictionActivityBody', () => {
    test('renders the outcome rate for a trade linked to a market', () => {
        const html = render(
            createActivity({
                topicId: 'bitcoin-up-or-down',
                title: 'Bitcoin Up or Down',
                conditionOutcomes: ['Up', 'Down'],
                conditionOutcomePrices: ['0.6', '0.4'],
                volume: '100',
            }),
        );

        expect(html).toContain('Bitcoin Up or Down');
        expect(html).toContain('Up - 78¢');
        expect(html).toContain('60¢');
        expect(html).toContain('40¢');
    });

    test('renders a trade without outcomes instead of crashing', () => {
        // FW-8211: the bets timeline returned a trade the backend had not linked to a market
        // (no title, conditionOutcomes or conditionOutcomePrices). The rate section reduced
        // over the missing prices and unmounted the whole profile tab.
        const html = render(createActivity());

        expect(html).toContain('2.5');
        expect(html).not.toContain('Buy ');
    });

    test('renders a resolved trade without outcomes instead of crashing', () => {
        const html = render(createActivity({ umaResolutionStatus: 'resolved' }));

        expect(html).not.toContain('Settled as');
    });
});
