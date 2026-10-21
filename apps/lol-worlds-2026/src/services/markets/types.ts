/** One team side of a match moneyline. */
export interface LolTeam {
    /** Display name, e.g. "Gen.G Esports". */
    name: string;
    /** Explicit short code override (e.g. "BLG"); derived when absent. */
    code?: string;
    /** First letter tile fallback, e.g. "G". */
    initial: string;
    /** YES clob token id — live-price subscription key. */
    assetId: string | null;
    /** Moneyline price 0–1 (from gamma or the CLOB socket). */
    price: number | null;
    /** Team brand color from the moneyline market's teams[] — same source as the bet detail page. */
    color: string | null;
}

export type LolMatchBucket = 'live' | 'today' | 'tomorrow' | 'later';

/** One LoL match event, normalized for the Active Markets card. */
export interface LolMatch {
    id: string;
    /** Parent event slug — bet deep-link + detail navigation target. */
    slug: string;
    bucket: LolMatchBucket;
    /** ISO start time. */
    startDate: string | null;
    /** Total event volume in USD. */
    volume: number;
    home: LolTeam;
    away: LolTeam;
    /** Live period label from the backend when in-play, e.g. "Q4" / "G2". */
    period: string | null;
    /** True while the backend reports the event in-play. */
    isLive: boolean;
}
