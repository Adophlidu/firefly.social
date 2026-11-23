import { describe, expect, it } from 'vitest';

import { splitPredictionCategoryTab } from '#/helpers/prediction/category/splitPredictionCategoryTab.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';

describe('splitPredictionCategoryTab', () => {
    it('defaults to Games without a tab segment', () => {
        expect(splitPredictionCategoryTab(['esports', 'lol'])).toEqual({ slugs: ['esports', 'lol'], tab: 'games' });
    });

    it('strips a trailing tab segment', () => {
        expect(splitPredictionCategoryTab(['esports', 'lol', 'props'])).toEqual({
            slugs: ['esports', 'lol'],
            tab: 'props',
        });
        expect(splitPredictionCategoryTab(['sports', 'fifwc', 'bracket'])).toEqual({
            slugs: ['sports', 'fifwc'],
            tab: 'bracket',
        });
    });

    it('keeps a lone segment and a trailing "games" as slugs', () => {
        expect(splitPredictionCategoryTab(['props'])).toEqual({ slugs: ['props'], tab: 'games' });
        expect(splitPredictionCategoryTab(['esports', 'games'])).toEqual({
            slugs: ['esports', 'games'],
            tab: 'games',
        });
    });
});

describe('RouteResolver.predictionCategory', () => {
    it('puts non-default tabs in the path', () => {
        expect(RouteResolver.predictionCategory({ slugs: ['esports', 'lol'], tab: 'props', appendRoot: false })).toBe(
            '/predictions/category/esports/lol/props',
        );
        expect(RouteResolver.predictionCategory({ slugs: ['esports', 'lol'], tab: 'games', appendRoot: false })).toBe(
            '/predictions/category/esports/lol',
        );
        expect(RouteResolver.predictionCategory({ slugs: [], appendRoot: false })).toBe(
            '/predictions/category/trending',
        );
    });
});
