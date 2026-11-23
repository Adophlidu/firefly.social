import { describe, expect, it } from 'vitest';

import type { PerpsShareImageParams } from '#/helpers/perpsShareImage.js';
import { buildPerpsShareTree, formatPerpsShareRoe } from '#/services/perpsShareImage/render.js';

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

    it('falls back to initials when the icon and the avatar are missing', () => {
        const text = textOf(buildPerpsShareTree(params, assets));
        expect(text).toContain('"T"');
        expect(text).toContain('"A"');
    });
});
