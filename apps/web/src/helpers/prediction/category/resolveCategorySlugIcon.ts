import { CRYPTO_QUICK_BUY_SLUG } from '#/helpers/prediction/category/cryptoCategoryConfig.js';
import type { PolymarketEventSlugListData } from '#/providers/types/Firefly.js';

// Backend points `live` at `media.firefly.land/polymarket/live-x4.png`, which returns 403 from S3,
// and Crypto Quick Buy shares the same broadcast glyph — render the local icon instead.
const LOCAL_LIVE_ICON_SLUGS = new Set(['live', CRYPTO_QUICK_BUY_SLUG]);

export function usesLocalLiveCategoryIcon(item: Pick<PolymarketEventSlugListData, 'slug'>): boolean {
    return LOCAL_LIVE_ICON_SLUGS.has(item.slug.toLowerCase());
}

export function resolveCategorySlugIcon(item: PolymarketEventSlugListData, isDarkMode: boolean): string | undefined {
    if (usesLocalLiveCategoryIcon(item)) return undefined;
    const icon = isDarkMode ? item.icon_night : item.icon_day;
    if (!icon) return undefined;
    const trimmed = icon.trim();
    return trimmed.length > 0 ? trimmed : undefined;
}

export function hasTertiaryCategories(item: PolymarketEventSlugListData): boolean {
    return (item.sub_slug?.length ?? 0) > 0;
}
