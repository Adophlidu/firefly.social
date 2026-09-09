/**
 * Country entry attached to a blocked geoblock item.
 *
 * Declared structurally here so both apps can keep their own generated
 * `Firefly.ts` response types without this Layer 1 package depending on them.
 */
export interface GeoblockCountryItemLike {
    country_code: string;
    country_name: string;
}

export interface GeoblockItemLike {
    blocked: boolean;
    type: 'bets' | 'swap' | 'perps';
    block_country_list: GeoblockCountryItemLike[];
}

export interface GeoblockResponseLike {
    ip: string;
    country: string;
    city: string;
    region: string;
    items: GeoblockItemLike[];
}

/** Fallback used when the geoblock API hasn't responded yet or has errored. Defaults to all allowed (fail-open). */
export const ALLOWED_EVERYTHING: GeoblockResponseLike = {
    ip: '',
    country: '',
    city: '',
    region: '',
    items: [
        { blocked: false, type: 'bets', block_country_list: [] },
        { blocked: false, type: 'swap', block_country_list: [] },
        { blocked: false, type: 'perps', block_country_list: [] },
    ],
};

export function isGeoBlocked(response: GeoblockResponseLike, type: 'bets' | 'swap' | 'perps'): boolean {
    return response.items.some((item) => item.type === type && item.blocked);
}
