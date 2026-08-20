import {
    resolveCryptoCoinFromEventListData,
    resolveCryptoCoinLabelFromEventListData,
} from '#/helpers/prediction/category/cryptoCoinPatterns.js';
import { getPredictionUpDownRecurrenceFromPolymarketEvent } from '#/providers/prediction/polymarket/resolveCryptoUpDownFromEvent.js';
import type { PolymarketEventListData } from '#/providers/types/Firefly.js';

/**
 * Collapses periodic crypto Up/Down markets into one event per coin × period (FW-8060).
 *
 * Gamma returns every live/upcoming window as a separate event, so the raw list holds several
 * near-identical "Bitcoin Up or Down - 3:00AM-3:15AM ET" cards. The card title then shows the
 * collapsed `{ticker} Up or Down {period}` (see `formatPolymarketCryptoCellForUI`), so duplicate
 * windows would render as identically-titled cards — collapse them before rendering.
 *
 * Per group, the kept event is the live window with the earliest `endDate` — the current window
 * when one is running, else the next upcoming one (see {@link pickCurrentWindow}). Non-Up/Down
 * events (hit-price, multistrike, weekly, non-crypto) pass through untouched, and group output
 * preserves the input order of each group's first occurrence.
 */
export function collapsePeriodicCryptoEvents(events: PolymarketEventListData[]): PolymarketEventListData[] {
    const now = Date.now();
    const groups = new Map<string, PolymarketEventListData[]>();
    const slots: Array<{ event: PolymarketEventListData } | { groupKey: string }> = [];

    for (const event of events) {
        const groupKey = resolvePeriodicCryptoGroupKey(event);
        if (!groupKey) {
            slots.push({ event });
            continue;
        }

        let group = groups.get(groupKey);
        if (!group) {
            group = [];
            groups.set(groupKey, group);
            slots.push({ groupKey });
        }
        group.push(event);
    }

    return slots.map((slot) => ('groupKey' in slot ? pickCurrentWindow(groups.get(slot.groupKey)!, now) : slot.event));
}

/** `coin × period` key, or `null` when the event is not a periodic Up/Down market. */
function resolvePeriodicCryptoGroupKey(event: PolymarketEventListData): string | null {
    const recurrence = getPredictionUpDownRecurrenceFromPolymarketEvent(event);
    if (!recurrence) return null;

    // Prefer the coin enum (unique per known coin); long-tail assets key on their resolved label.
    // Lowercased so `bitcoin` (enum) and `Bitcoin` (tag label) can never split one coin in two.
    const coin = resolveCryptoCoinFromEventListData(event) ?? resolveCryptoCoinLabelFromEventListData(event);
    if (!coin) return null;

    return `${coin.toLowerCase()}:${recurrence}`;
}

/** Parses an ISO-ish timestamp; `null` for empty/unparsable values (treated as "no date"). */
export const toTime = (value: string): number | null => {
    if (!value) return null;
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? null : time;
};

/**
 * Picks the event to keep for one collapsed group: the live window with the earliest `endDate`.
 * The current window ends soonest; when no window is live yet, the earliest-ending live one is the
 * next upcoming window — one rule covers both. gamma's `endDate` is the real window end, while the
 * event-level `startDate` is the event creation time (often a day before the window — verified
 * against live 5m data), so `startDate` is deliberately not used for ordering. Events with no
 * parsable/still-live endDate (all zombies or undated) fall back to the first-seen one.
 */
function pickCurrentWindow(events: PolymarketEventListData[], now: number): PolymarketEventListData {
    let best: PolymarketEventListData | null = null;
    let bestEnd: number | null = null;

    for (const event of events) {
        const end = toTime(event.endDate);
        if (end === null || end < now) continue;
        if (bestEnd === null || end < bestEnd) {
            best = event;
            bestEnd = end;
        }
    }

    return best ?? events[0];
}
