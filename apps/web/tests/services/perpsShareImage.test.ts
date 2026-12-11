import { describe, expect, it } from 'vitest';

import {
    formatPerpsShareRoe,
    type PerpsRecapShareImageParams,
    type PerpsShareImageParams,
} from '#/helpers/perpsShareImage.js';
import { buildPerpsRecapShareTree, buildPerpsShareTree } from '#/services/perpsShareImage/render.js';

const params: PerpsShareImageParams = {
    coin: 'xyz:TSLA',
    side: 'short',
    leverage: 10,
    roe: -21.07,
    entryPrice: '$412.50',
    markPrice: '$421.19',
    identity: { displayName: 'alice.eth' },
};

const assets = { coinIcon: null, avatar: null };

function textOf(node: unknown): string {
    return JSON.stringify(node);
}

describe('formatPerpsShareRoe', () => {
    it('signs the return and keeps two decimals', () => {
        expect(formatPerpsShareRoe(38.416)).toBe('+38.42%');
        expect(formatPerpsShareRoe(-21.07)).toBe('-21.07%');
        expect(formatPerpsShareRoe(0)).toBe('+0.00%');
    });

    it('drops the decimals of a huge return so the line stays short', () => {
        expect(formatPerpsShareRoe(123_456.78)).toBe('+123,457%');
    });
});

describe('buildPerpsShareTree', () => {
    it('shows the market without its dex prefix, the side, leverage and prices', () => {
        const text = textOf(buildPerpsShareTree(params, assets));
        expect(text).toContain('"TSLA-USDC"');
        expect(text).not.toContain('xyz:');
        expect(text).toContain('"Short"');
        expect(text).toContain('"10x"');
        expect(text).toContain('"-21.07%"');
        expect(text).toContain('"$412.50"');
        expect(text).toContain('"$421.19"');
        expect(text).toContain('"alice.eth"');
    });

    it('labels a closed trade by its result and exit price', () => {
        const open = textOf(buildPerpsShareTree(params, assets));
        expect(open).toContain('"PNL (ROE)"');
        expect(open).toContain('"Mark Price"');
        expect(open).not.toContain('Exit Price');

        const closed = textOf(buildPerpsShareTree({ ...params, closed: true }, assets));
        expect(closed).toContain('"CLOSED PNL (ROE)"');
        expect(closed).toContain('"Exit Price"');
        expect(closed).not.toContain('Mark Price');
        expect(closed).toContain('"$421.19"');
    });

    it('falls back to initials when the icon and the avatar are missing', () => {
        const text = textOf(buildPerpsShareTree(params, assets));
        expect(text).toContain('"T"');
        expect(text).toContain('"A"');
    });
});

const recap: PerpsRecapShareImageParams = {
    variant: 'recap',
    closedTrades: 12,
    winRate: 66.6,
    longShare: 75,
    mostTradedCoin: 'xyz:TSLA',
    bestTrade: { coin: 'BTC', percent: 12.345 },
    weekReturn: 8.5,
    endTime: Date.UTC(2026, 11, 10, 12),
    identity: { displayName: 'alice.eth' },
};

describe('buildPerpsRecapShareTree', () => {
    it('shows the week return as the hero and every other figure in the grid', () => {
        const text = textOf(buildPerpsRecapShareTree(recap, assets));
        expect(text).toContain('"Weekly Recap"');
        expect(text).toContain('"Dec 3 – Dec 10, 2026"');
        expect(text).toContain('"7D RETURN"');
        expect(text).toContain('"+8.50%"');
        expect(text).toContain('"12"');
        expect(text).toContain('"67%"');
        expect(text).toContain('"75% / 25%"');
        expect(text).toContain('"TSLA"');
        expect(text).not.toContain('xyz:');
        expect(text).toContain('"BTC +12.35%"');
        expect(text).toContain('"alice.eth"');
    });

    it('never puts a dollar sign on the card', () => {
        expect(textOf(buildPerpsRecapShareTree(recap, assets))).not.toContain('$');
    });

    it('falls back to the win rate as the hero without a week return', () => {
        const text = textOf(buildPerpsRecapShareTree({ ...recap, weekReturn: undefined }, assets));
        expect(text).toContain('"WIN RATE"');
        expect(text).not.toContain('7D RETURN');
        expect(text).not.toContain('"Win Rate"');
        expect(text).toContain('"67%"');
    });

    it('leaves out the figures it was not given', () => {
        const text = textOf(
            buildPerpsRecapShareTree({ ...recap, mostTradedCoin: undefined, bestTrade: undefined }, assets),
        );
        expect(text).not.toContain('Most Traded');
        expect(text).not.toContain('Best Trade');
        expect(text).toContain('"Closed Trades"');
    });

    it('shows a losing week in the down colour', () => {
        const text = textOf(buildPerpsRecapShareTree({ ...recap, weekReturn: -4.2 }, assets));
        expect(text).toContain('"-4.20%"');
        expect(text).toContain('rgba(250,70,70,0.22)');
    });
});
