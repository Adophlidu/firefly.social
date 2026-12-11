import { describe, expect, it } from 'vitest';

import { CRYPTO_QUICK_BUY_SLUG } from '#/helpers/prediction/category/cryptoCategoryConfig.js';
import {
    hasTertiaryCategories,
    resolveCategorySlugIcon,
    usesLocalLiveCategoryIcon,
} from '#/helpers/prediction/category/resolveCategorySlugIcon.js';
import type { PolymarketEventSlugListData } from '#/providers/types/Firefly.js';

function slugItem(overrides: Partial<PolymarketEventSlugListData> = {}): PolymarketEventSlugListData {
    return {
        slug: 'basketball',
        label: 'Basketball',
        sub_slug: [],
        ...overrides,
    };
}

describe('resolveCategorySlugIcon', () => {
    it('routes live and quick-buy slugs to the local live icon even when backend sends a dead URL', () => {
        const live = slugItem({
            slug: 'live',
            label: 'Live',
            icon_day: 'https://media.firefly.land/polymarket/live-x4.png',
            icon_night: 'https://media.firefly.land/polymarket/live-x4.png',
        });
        const quickBuy = slugItem({ slug: CRYPTO_QUICK_BUY_SLUG, label: 'Quick Buy' });

        expect(usesLocalLiveCategoryIcon(live)).toBe(true);
        expect(usesLocalLiveCategoryIcon(quickBuy)).toBe(true);
        expect(resolveCategorySlugIcon(live, false)).toBeUndefined();
        expect(resolveCategorySlugIcon(live, true)).toBeUndefined();
        expect(resolveCategorySlugIcon(quickBuy, false)).toBeUndefined();
        expect(resolveCategorySlugIcon(quickBuy, true)).toBeUndefined();
    });

    it('resolves trimmed day and night icon URLs for regular categories', () => {
        const basketball = slugItem({
            icon_day: ' https://media.firefly.land/uploads/images/NBA_day.png ',
            icon_night: 'https://media.firefly.land/uploads/images/NBA_night.png',
        });

        expect(usesLocalLiveCategoryIcon(basketball)).toBe(false);
        expect(resolveCategorySlugIcon(basketball, false)).toBe(
            'https://media.firefly.land/uploads/images/NBA_day.png',
        );
        expect(resolveCategorySlugIcon(basketball, true)).toBe(
            'https://media.firefly.land/uploads/images/NBA_night.png',
        );
    });

    it('returns undefined when icon URLs are missing or blank', () => {
        expect(resolveCategorySlugIcon(slugItem({ icon_day: '   ', icon_night: '' }), false)).toBeUndefined();
        expect(resolveCategorySlugIcon(slugItem({ icon_day: '   ', icon_night: '' }), true)).toBeUndefined();
    });

    it('detects tertiary categories from sub_slug', () => {
        expect(hasTertiaryCategories(slugItem({ sub_slug: [] }))).toBe(false);
        expect(hasTertiaryCategories(slugItem({ sub_slug: [slugItem({ slug: 'nba', label: 'NBA' })] }))).toBe(true);
    });
});
