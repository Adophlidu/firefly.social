import type { HotpotShop } from '#/lib/api.js';

export const SHOP_DETAILS: Record<HotpotShop, { name: string; detail: string }> = {
    Sands: { name: 'Marina Bay Sands', detail: 'The Shoppes, L1-01' },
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

const LAST_SHOP_KEY = 'hotpot:staff-last-shop';

export function readLastShop(available: readonly string[] | undefined): HotpotShop | null {
    try {
        const saved = window.localStorage.getItem(LAST_SHOP_KEY);
        if (!saved || !(saved in SHOP_DETAILS)) return null;
        const options = resolveShopDetails(available);
        return options.some((item) => item.shop === saved) ? (saved as HotpotShop) : null;
    } catch {
        return null;
    }
}

export function saveLastShop(shop: HotpotShop) {
    try {
        window.localStorage.setItem(LAST_SHOP_KEY, shop);
    } catch {
        // Storage unavailable (private mode, blocked); the picker just won't be remembered.
    }
}
