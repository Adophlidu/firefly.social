import { envs } from '@dimensiondev/envs/web';
import { createCardsQueryKeys } from '@dimensiondev/renaiss/queryKeys';

/** The Renaiss network every `/v1/renaiss/*` request targets. */
export const RENAISS_NETWORK = envs.external.NEXT_PUBLIC_RENAISS_NETWORK;

/** Wallet iframe path of the Cards account page (owned by FW-8222). */
export const CARDS_WALLET_PATH = '/cards';
/**
 * Wallet iframe path that funds the Cards account (FW-8222): the Transfer page as Tokens → Cards.
 * The wallet's NAVIGATE bridge handler splits the query into TanStack search params.
 */
export const CARDS_DEPOSIT_WALLET_PATH = '/transfer?from=tokens&to=cards';

/** localStorage key set to `'1'` once the Legal Disclaimer has been acknowledged on this device. */
export const CARDS_DISCLAIMER_STORAGE_KEY = 'firefly.cards.disclaimer.acknowledged';

/**
 * Locations the Legal Disclaimer names as restricted (ISO 3166-1 alpha-2, regions ISO 3166-2).
 * The disclaimer is informational: it is shown to visitors from these locations, not enforced.
 */
export const CARDS_RESTRICTED_LOCATIONS: {
    countries: readonly string[];
    regions: Readonly<Record<string, readonly string[]>>;
} = {
    countries: [
        // Countries named in the disclaimer.
        'US',
        'CN',
        'HK',
        'SY',
        'SD',
        'MM',
        'CD',
        'LY',
        'SO',
        'ZW',
        'BY',
        'CA',
        'CU',
        'KP',
        'IR',
        'RU',
        'GB',
        'VE',
        'YE',
        // "The Balkans region": the territory of the former Yugoslavia plus Albania.
        'AL',
        'BA',
        'HR',
        'XK',
        'ME',
        'MK',
        'RS',
        'SI',
    ],
    regions: {
        // Ukrainian regions: Crimea, Sevastopol, Donetsk, Luhansk, Kherson, Zaporizhzhia.
        // Russia is already restricted as a whole country.
        UA: ['43', '40', '14', '09', '65', '23'],
    },
};

export const CARDS_QUERY_KEYS = createCardsQueryKeys(RENAISS_NETWORK);
