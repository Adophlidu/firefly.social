import { CARDS_RESTRICTED_LOCATIONS } from '#/constants/cards.js';

export interface VisitorGeo {
    /** ISO 3166-1 alpha-2 country code, `null` when unknown. */
    country: string | null;
    /** ISO 3166-2 subdivision code without the country prefix, `null` when unknown. */
    region: string | null;
}

/**
 * Whether the Legal Disclaimer applies to a visitor at `geo`: a listed country, a listed region of
 * a country restricted only in part, or an unknown country (the disclaimer errs on showing).
 */
export function isCardsRestrictedLocation(geo: VisitorGeo | null): boolean {
    const country = geo?.country?.trim().toUpperCase();
    if (!country) return true;
    if (CARDS_RESTRICTED_LOCATIONS.countries.includes(country)) return true;

    const regions = CARDS_RESTRICTED_LOCATIONS.regions[country];
    const region = geo?.region?.trim().toUpperCase();
    return !!regions && !!region && regions.includes(region);
}
