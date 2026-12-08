import type { HotpotShop } from '#/app/hotpot/lib/api.js';

export const SHOP_DETAILS: Record<HotpotShop, { name: string; detail: string }> = {
    Sands: { name: 'Marina Bay Sands', detail: 'The Shoppes, B2-01' },
    Bugis: { name: 'Bugis+', detail: 'Bugis+, Level 4 (#04-01)' },
    Square: { name: 'Marina Square', detail: 'Marina Square, #01-19' },
};

export function resolveShopDetails(shops: readonly string[] | undefined) {
    const keys = (shops?.length ? shops : (['Sands', 'Square', 'Bugis'] as const)) as HotpotShop[];
    return keys.map((shop) => ({
        shop,
        name: SHOP_DETAILS[shop]?.name ?? shop,
        detail: SHOP_DETAILS[shop]?.detail ?? '',
    }));
}
