import { describe, expect, it } from 'vitest';

import { collectMarketConditionIds } from '#/helpers/prediction/collectMarketConditionIds.js';
import type { BetsMarketDataForUI } from '#/types/prediction.js';

function market(conditionId: string, id = conditionId): BetsMarketDataForUI {
    return {
        id,
        conditionId,
        questionId: `${id}-question`,
        title: `${id}-title`,
        volume: '0',
        isResolved: false,
        isClosed: false,
        createTime: 0,
        outcomes: [],
    };
}

describe('collectMarketConditionIds', () => {
    it('collects top-level condition ids from plain markets', () => {
        expect(collectMarketConditionIds([market('home'), market('corners')])).toEqual(['home', 'corners']);
    });

    it('includes the nested draw/away legs of merged 3-way sport markets', () => {
        const merged: BetsMarketDataForUI = {
            ...market('home'),
            originalMoneylineMarkets: [market('home'), market('draw'), market('away')],
        };
        expect(collectMarketConditionIds([merged])).toEqual(['home', 'home', 'draw', 'away']);
    });

    it('skips undefined and empty originalMoneylineMarkets', () => {
        expect(collectMarketConditionIds([market('a'), { ...market('b'), originalMoneylineMarkets: [] }])).toEqual([
            'a',
            'b',
        ]);
    });

    it('returns an empty array for no markets', () => {
        expect(collectMarketConditionIds([])).toEqual([]);
    });
});
