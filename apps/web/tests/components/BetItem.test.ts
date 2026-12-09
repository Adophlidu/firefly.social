import { PredictionPlatform } from '@dimensiondev/enums';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/ui/ClickableButton', () => ({
    ClickableButton: ({ children }: { children: ReactNode }) => createElement('button', null, children),
}));
vi.mock('#/components/Link.js', () => ({
    Link: ({ children }: { children: ReactNode }) => createElement('a', null, children),
}));
vi.mock('#/components/Prediction/PredictionBookmarkButton.js', () => ({
    PredictionBookmarkButton: () => createElement('span', { 'data-testid': 'prediction-bookmark' }),
}));
vi.mock('#/components/Prediction/PredictionEventImage.js', () => ({ PredictionEventImage: () => null }));
vi.mock('#/components/Prediction/Sport/SportBetItem.js', () => ({
    SportBetItem: ({ hideBookmark }: { hideBookmark?: boolean }) =>
        createElement('div', { 'data-sport-hide-bookmark': String(!!hideBookmark) }),
}));
vi.mock('#/components/RedPacket/Timer.js', () => ({ Timer: () => null }));
vi.mock('#/fonts/bedStead/index.js', () => ({ bedStead: { className: 'bedstead' } }));
vi.mock('#/helpers/openPredictionPage.js', () => ({ openPredictionPage: vi.fn() }));

import { BetItem } from '#/components/BetItem.js';
import type { BetsEventDataForUI, BetsMarketDataForUI } from '#/types/prediction.js';

function market(id: string, prices: [string, string], overrides: Partial<BetsMarketDataForUI> = {}) {
    return {
        id,
        conditionId: id,
        questionId: id,
        title: id,
        groupItemTitle: id,
        volume: '1000',
        isResolved: false,
        isClosed: false,
        createTime: 0,
        slug: id,
        outcomes: [
            { id: `${id}-yes`, label: 'Yes', price: prices[0] },
            { id: `${id}-no`, label: 'No', price: prices[1] },
        ],
        ...overrides,
    } as BetsMarketDataForUI;
}

function event(markets: BetsMarketDataForUI[], overrides: Partial<BetsEventDataForUI> = {}) {
    return {
        id: 'event',
        slug: 'event',
        title: 'Israel military action against Iraq before November?',
        endTime: Date.now() + 40 * 24 * 3600 * 1000,
        isSingleEvent: markets.length === 1,
        platform: PredictionPlatform.Polymarket,
        status: 'active',
        volume: '234560000',
        startDate: new Date(Date.now() - 3600 * 1000).toISOString(),
        markets,
        ...overrides,
    } as BetsEventDataForUI;
}

function render(data: BetsEventDataForUI, options?: { hideBookmark?: boolean }) {
    return renderToStaticMarkup(
        createElement(BetItem, {
            event: data,
            platform: PredictionPlatform.Polymarket,
            hideBookmark: options?.hideBookmark,
        }),
    );
}

describe('BetItem (FW-8380)', () => {
    test('a single market shows priced buttons, without volume or a rate bar', () => {
        const html = render(event([market('m', ['0.899', '0.101'])]));

        // NEW is decided from the clock after mount; the prerendered shell omits it.
        expect(html).not.toContain('NEW');
        expect(html).toContain('Yes 89.9¢');
        expect(html).toContain('No 10.1¢');
        expect(html).not.toContain('Vol.');
        expect(html).not.toContain('h-1');
    });

    test('a settled single market shows the result under the title and no buttons', () => {
        const html = render(event([market('m', ['0', '1'], { isResolved: true })]));

        expect(html).toMatch(/Ended:.*No.*won/);
        expect(html).not.toContain('<button');
    });

    test('a multi-market event shows the two most contested options and no "+N others"', () => {
        const html = render(
            event([
                market('62,000', ['1', '0']),
                market('62,200', ['0.98', '0.02']),
                market('62,400', ['0.25', '0.75']),
                market('62,600', ['0.1', '0.9']),
                market('62,800', ['0', '1']),
            ]),
        );

        expect(html).toContain('62,200');
        expect(html).toContain('62,400');
        expect(html).not.toContain('62,000');
        expect(html).not.toContain('62,600');
        expect(html).not.toContain('62,800');
        expect(html).not.toContain('others');
        expect(html).not.toContain('Vol.');
    });

    test('renders the event bookmark button by default and hides it when hideBookmark is set', () => {
        const data = event([market('m', ['0.899', '0.101'])]);
        expect(render(data)).toContain('data-testid="prediction-bookmark"');
        expect(render(data, { hideBookmark: true })).not.toContain('data-testid="prediction-bookmark"');
    });

    test('forwards hideBookmark to SportBetItem for sport events', () => {
        const sportEvent = event([market('m', ['0.5', '0.5'])], {
            sportData: {} as BetsEventDataForUI['sportData'],
        });
        expect(render(sportEvent)).toContain('data-sport-hide-bookmark="false"');
        expect(render(sportEvent, { hideBookmark: true })).toContain('data-sport-hide-bookmark="true"');
    });
});
