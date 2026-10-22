import type {
    PolymarketEventListData,
    PolymarketSportsEvent,
    PolymarketSportsListResponse,
    PolymarketSportsMarketData,
    PolymarketSportsMarketTeam,
} from '#/providers/types/Firefly.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Gamma fields the sports payload also carries but PolymarketEventListData doesn't type. */
interface GammaTagEvent extends PolymarketEventListData {
    /** Real match time — gamma's startDate is the event's creation time. */
    startTime?: string | null;
    /** Set on series child events; only top-level events are matches. */
    parentEventId?: string | null;
    /** Event-level team metadata; the moneyline's own teams take precedence. */
    teams?: PolymarketSportsMarketTeam[] | null;
}

function findGammaMoneylineMarket(event: GammaTagEvent): PolymarketSportsMarketData | undefined {
    return event.markets?.find((market) => (market as PolymarketSportsMarketData).sportsMarketType === 'moneyline') as
        | PolymarketSportsMarketData
        | undefined;
}

/** First parseable start: the event's startTime, else the moneyline gameStartTime, else gamma's creation-time startDate. */
function resolveGammaStartMs(event: GammaTagEvent, moneyline: PolymarketSportsMarketData | undefined): number | null {
    for (const candidate of [event.startTime, moneyline?.gameStartTime, event.startDate]) {
        if (!candidate) continue;

        const ms = new Date(candidate).getTime();
        if (!Number.isNaN(ms)) return ms;
    }

    return null;
}

function localDayStart(ms: number): number {
    const date = new Date(ms);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/**
 * Reshapes gamma tag events into the sports-list buckets the category Games
 * tab renders. The sports/list endpoint scopes by league tags only, so a
 * tag-scoped list (e.g. a campaign tag) comes from gamma — the same payload
 * family: the moneyline market carries teams, prices and the start time.
 * Sports-only fields (game_status, scores) stay absent, so in-play matches
 * render as scheduled cards; prop-only events stay in their bucket and are
 * dropped by the displayable filter, as on the campaign page.
 */
export function gammaEventsToSportsList(
    events: PolymarketEventListData[],
    timezone = 'UTC',
): PolymarketSportsListResponse {
    const live: PolymarketSportsEvent[] = [];
    const today: PolymarketSportsEvent[] = [];
    const tomorrow: PolymarketSportsEvent[] = [];
    const afterTomorrow: PolymarketSportsEvent[] = [];

    const now = Date.now();
    const todayDay = localDayStart(now);

    for (const raw of events) {
        const event = raw as GammaTagEvent;
        // Series children resolve to their parent; only top-level events are matches.
        if (event.parentEventId) continue;

        const moneyline = findGammaMoneylineMarket(event);
        const startMs = resolveGammaStartMs(event, moneyline);
        // The match time beats gamma's creation-time startDate everywhere downstream.
        const startDate = startMs !== null ? new Date(startMs).toISOString() : event.startDate;

        const mapped: PolymarketSportsEvent = {
            ...event,
            startDate,
            markets: event.markets?.map((market) =>
                market === moneyline
                    ? ({
                          ...market,
                          gameStartTime: startDate,
                          teams: moneyline.teams ?? event.teams ?? undefined,
                      } as PolymarketSportsMarketData)
                    : market,
            ),
        };

        // Gamma has no game_status; a match is in play between its start and end times.
        const endMs = event.endDate ? new Date(event.endDate).getTime() : Number.NaN;
        const isLive = startMs !== null && Number.isFinite(endMs) && startMs <= now && now < endMs;

        if (isLive) live.push(mapped);
        else if (startMs === null) afterTomorrow.push(mapped);
        else {
            const startDay = localDayStart(startMs);
            if (startDay === todayDay) today.push(mapped);
            else if (startDay === todayDay + DAY_MS) tomorrow.push(mapped);
            else afterTomorrow.push(mapped);
        }
    }

    return { timezone, live, today, tomorrow, afterTomorrow, afterThreeDays: [], closed: [] };
}
