import { PredictionPlatform } from '@dimensiondev/enums';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/ui/ClickableButton', () => ({
    ClickableButton: ({ children }: { children: React.ReactNode }) => createElement('button', null, children),
}));
vi.mock('#/components/Prediction/PredictionActivityTxType.js', () => ({ PredictionActivityTxType: () => null }));
vi.mock('#/components/Prediction/PredictionEventImage.js', () => ({ PredictionEventImage: () => null }));
vi.mock('#/components/Prediction/Sport/SportOutcomePill.js', () => ({ SportOutcomePill: () => null }));
vi.mock('#/components/RedPacket/Timer.js', () => ({ Timer: () => null }));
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
    test('renders the market with a priced buy button per outcome and no volume or rate bar', () => {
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
        expect(html).toContain('Up 60.0¢');
        expect(html).toContain('Down 40.0¢');
        // FW-8380: the trade's shares pill, the ratio bar and the volume are gone.
        expect(html).not.toContain('shares');
        expect(html).not.toContain('h-1');
        expect(html).not.toContain('$100');
    });

    test('shows the settled result under the title instead of buy buttons', () => {
        const html = render(
            createActivity({
                title: 'Bitcoin Up or Down',
                conditionOutcomes: ['Up', 'Down'],
                conditionOutcomePrices: ['0', '1'],
                umaResolutionStatus: 'resolved',
            }),
        );

        expect(html).toMatch(/Ended:.*Down.*won/);
        expect(html).not.toContain('Up 0.0¢');
    });

    test('renders a trade without outcomes instead of crashing', () => {
        // FW-8211: the bets timeline returned a trade the backend had not linked to a market
        // (no title, conditionOutcomes or conditionOutcomePrices). The rate section reduced
        // over the missing prices and unmounted the whole profile tab.
        const html = render(createActivity());

        expect(html).not.toContain('<button');
        expect(html).not.toMatch(/>0</);
    });

    test('renders a resolved trade without outcomes instead of crashing', () => {
        const html = render(createActivity({ umaResolutionStatus: 'resolved' }));

        expect(html).not.toContain('Ended');
    });
});
