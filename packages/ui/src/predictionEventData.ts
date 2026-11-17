const ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

export type PredictionEventPlatform = 'polymarket' | 'opinion';

export interface PredictionEventTarget {
    platform: PredictionEventPlatform;
    /** Polymarket event slug, or Opinion numeric topic id. */
    id: string;
    /** The event groups several sub-markets rather than one Yes/No question. */
    multi: boolean;
}

/**
 * Parse a `@firefly/prediction-event` payload into a lookup target. Identity only —
 * extra keys, a bad platform, or a malformed id → null, so the client renders
 * nothing rather than a broken card.
 */
export function parsePredictionEventPayload(payload: Record<string, unknown>): PredictionEventTarget | null {
    const { platform, id, multi } = payload;

    if (platform !== 'polymarket' && platform !== 'opinion') return null;
    if (typeof id !== 'string' || !ID.test(id)) return null;
    if (multi !== undefined && typeof multi !== 'boolean') return null;

    return { platform, id, multi: multi === true };
}

export interface PredictionOutcome {
    label: string;
    /** Implied probability, 0–100. */
    percent: number;
}

export interface PredictionEventCardData {
    platform: PredictionEventPlatform;
    title: string;
    image?: string;
    /** Resolution / cutoff time, ms epoch. */
    endDate?: number;
    volumeUsd?: number;
    closed: boolean;
    /** Top outcomes by probability, already sorted desc and capped. */
    outcomes: PredictionOutcome[];
    /** firefly.social event detail page. */
    href: string;
}

/** How many outcome rows the compact card shows. */
export const PREDICTION_OUTCOME_LIMIT = 4;

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function unwrapFireflyData(body: unknown): unknown {
    if (!isPlainObject(body)) return body;
    if ('data' in body) return body.data;
    return body;
}

function toNumber(value: unknown): number | undefined {
    if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
    if (typeof value === 'string' && value.trim() !== '') {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : undefined;
    }
    return undefined;
}

function toPositive(value: unknown): number | undefined {
    const n = toNumber(value);
    return n !== undefined && n > 0 ? n : undefined;
}

/** A price string/number in 0–1 → a 0–100 percent (1 decimal), clamped. `undefined` when unparseable. */
function toPercent(value: unknown): number | undefined {
    const n = toNumber(value);
    if (n === undefined) return undefined;
    return Math.max(0, Math.min(100, Math.round(n * 1000) / 10));
}

function parseJsonArray(value: unknown): unknown[] {
    if (Array.isArray(value)) return value;
    if (typeof value !== 'string') return [];

    try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function finalizeOutcomes(outcomes: PredictionOutcome[]): PredictionOutcome[] {
    return outcomes
        .filter((outcome) => outcome.label && Number.isFinite(outcome.percent))
        .sort((a, b) => b.percent - a.percent)
        .slice(0, PREDICTION_OUTCOME_LIMIT);
}

function toStr(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

/** Map `/v1/polymarket/event/detail` onto the compact card shape. */
export function parsePolymarketEvent(
    raw: unknown,
    id: string,
    multi: boolean,
    siteUrl: string,
): PredictionEventCardData | null {
    const data = unwrapFireflyData(raw);
    if (!isPlainObject(data) || 'error' in data) return null;

    const title = toStr(data.title);
    if (!title) return null;

    const markets = Array.isArray(data.markets) ? data.markets.filter(isPlainObject) : [];

    let outcomes: PredictionOutcome[] = [];
    if (markets.length > 1) {
        // Placeholder sub-markets (`active: false`) carry an empty-book midpoint, not a real price.
        const tradable = markets.filter((market) => market.active !== false);
        const live = tradable.length ? tradable : markets;
        // A settled sub-market stays at 100% or 0%: while others still trade, the settled ones would fill the card.
        const open = live.filter((market) => market.closed !== true);
        // A candidate field: one row per sub-market, using its "Yes" price.
        outcomes = (open.length ? open : live).map((market) => {
            const prices = parseJsonArray(market.outcomePrices);
            return {
                label: toStr(market.groupItemTitle) || toStr(market.question),
                percent: toPercent(prices[0]) ?? Number.NaN,
            };
        });
    } else if (markets.length === 1) {
        const market = markets[0]!;
        const labels = parseJsonArray(market.outcomes);
        const prices = parseJsonArray(market.outcomePrices);
        outcomes = labels.map((label, index) => ({
            label: toStr(label),
            percent: toPercent(prices[index]) ?? Number.NaN,
        }));
    }

    const query = multi ? '?type=multi' : '';

    return {
        platform: 'polymarket',
        title,
        image: toStr(data.icon) || toStr(data.image) || undefined,
        endDate: toStr(data.endDate) ? Date.parse(toStr(data.endDate)) || undefined : undefined,
        volumeUsd: toPositive(data.volume),
        closed: data.closed === true,
        outcomes: finalizeOutcomes(outcomes),
        href: `${siteUrl}/polymarket/event/${encodeURIComponent(id)}${query}`,
    };
}

/** Map `/v1/opinion/market/detail` (`.result.data`) onto the compact card shape. */
export function parseOpinionEvent(
    raw: unknown,
    id: string,
    multi: boolean,
    siteUrl: string,
): PredictionEventCardData | null {
    let detail = unwrapFireflyData(raw);
    // Opinion nests the payload one more level: { errno, result: { data } }.
    if (isPlainObject(detail) && isPlainObject(detail.result) && isPlainObject(detail.result.data)) {
        detail = detail.result.data;
    }
    if (!isPlainObject(detail)) return null;

    const title = toStr(detail.title);
    if (!title) return null;

    const children = Array.isArray(detail.childList) ? detail.childList.filter(isPlainObject) : [];

    const outcomes: PredictionOutcome[] = children.length
        ? children.map((child) => ({
              label: toStr(child.titleShort) || toStr(child.title),
              percent: toPercent(child.yesMarketPrice) ?? Number.NaN,
          }))
        : [
              { label: toStr(detail.yesLabel) || 'Yes', percent: toPercent(detail.yesMarketPrice) ?? Number.NaN },
              { label: toStr(detail.noLabel) || 'No', percent: toPercent(detail.noMarketPrice) ?? Number.NaN },
          ];

    const cutoff = toNumber(detail.cutoffTime);
    const query = multi ? '?type=multi' : '';

    return {
        platform: 'opinion',
        title,
        image: toStr(detail.thumbnailUrl) || undefined,
        endDate: cutoff ? cutoff * 1000 : undefined,
        volumeUsd: toPositive(detail.volume),
        closed: detail.status === 4,
        outcomes: finalizeOutcomes(outcomes),
        href: `${siteUrl}/opinion/event/${encodeURIComponent(id)}${query}`,
    };
}
