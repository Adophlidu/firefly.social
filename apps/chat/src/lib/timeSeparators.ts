import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import type { SessionStreamEvent } from 'eve/client';

import { clearCommandMessageId } from '#/lib/clearCommand.js';
import { compactCommandMessageId } from '#/lib/compactCommand.js';
import { tagId } from '#/lib/threadSegments.js';

const DAY_MS = 86_400_000;
const USER_ID_SUFFIX = ':user';

/**
 * When each confirmed user message reached the server, keyed by message id.
 * eve names a consumed message `<deliveryId>:user`, but one this tab sent
 * keeps its optimistic id, so those are timed by their turn. Session command
 * rows are timed by their context change. `tag` is the one the messages' ids carry.
 */
export function collectUserMessageTimes(
    events: readonly SessionStreamEvent[] | undefined,
    messages: readonly ChatMessage[],
    tag: string | null = null,
): Map<string, number> {
    const byDelivery = new Map<string, number>();
    const byTurn = new Map<string, number>();
    const times = new Map<string, number>();
    for (const event of events ?? []) {
        if (event.type !== 'delivery.consumed' && event.type !== 'context.settled') continue;
        const time = Date.parse(event.meta.at);
        if (!Number.isFinite(time)) continue;
        if (event.type === 'context.settled') {
            if (event.data.kind === 'clear') {
                times.set(tagId(clearCommandMessageId(event.data.changeId), tag), time);
            } else if (event.data.kind === 'compaction') {
                times.set(tagId(compactCommandMessageId(event.data.changeId), tag), time);
            }
            continue;
        }
        byDelivery.set(tagId(`${event.data.deliveryId}${USER_ID_SUFFIX}`, tag), time);
        const turnId = tagId(event.data.turnId, tag);
        if (!byTurn.has(turnId)) byTurn.set(turnId, time);
    }

    for (const message of messages) {
        if (message.role !== 'user' || times.has(message.id)) continue;
        const turnId = message.metadata?.turnId;
        const time = byDelivery.get(message.id) ?? (turnId === undefined ? undefined : byTurn.get(turnId));
        if (time !== undefined) times.set(message.id, time);
    }

    return times;
}

/** When each turn's reply settled: its `turn.settled`, or its latest finished text while it runs. */
export function collectTurnEndTimes(
    events: readonly SessionStreamEvent[] | undefined,
    tag: string | null = null,
): Map<string, number> {
    const times = new Map<string, number>();
    for (const event of events ?? []) {
        let turnId: string | undefined;
        if (event.type === 'turn.settled') turnId = event.data.turnId;
        else if (event.type === 'content.completed' && event.data.kind === 'text') turnId = event.scope?.turnId;
        if (turnId === undefined) continue;
        const time = Date.parse(event.meta.at);
        if (Number.isFinite(time)) times.set(tagId(turnId, tag), time);
    }

    return times;
}

function startOfDay(time: number): number {
    const date = new Date(time);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/**
 * Groups user messages by local calendar day and returns the first message of
 * each day with that message's time. By default a thread whose first day is
 * today gets no labels (live chat); pass `includeToday` for shared snapshots
 * so the first day is labelled even when it is today. Optimistic and queued
 * messages have no server time yet and count as sent `now`.
 */
export function resolveTimeSeparators(
    messages: readonly ChatMessage[],
    times: ReadonlyMap<string, number>,
    now: number,
    options?: { includeToday?: boolean },
): Map<string, number> {
    const includeToday = options?.includeToday === true;
    const separators = new Map<string, number>();
    const today = startOfDay(now);
    let currentDay: number | null = null;
    for (const message of messages) {
        if (message.role !== 'user') continue;
        const time = times.get(message.id) ?? (message.metadata?.status === 'complete' ? undefined : now);
        if (time === undefined) continue;
        const day = startOfDay(time);
        if (day === currentDay) continue;
        if (includeToday || currentDay !== null || day !== today) separators.set(message.id, time);
        currentDay = day;
    }

    return separators;
}

const dayFormatters = new Map<string, Intl.RelativeTimeFormat>();
const dateTimeFormatters = new Map<string, Intl.DateTimeFormat>();

function relativeDayFormatter(locale: string): Intl.RelativeTimeFormat {
    let formatter = dayFormatters.get(locale);
    if (!formatter) {
        formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
        dayFormatters.set(locale, formatter);
    }
    return formatter;
}

function dateTimeFormatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    const key = `${locale}|${JSON.stringify(options)}`;
    let formatter = dateTimeFormatters.get(key);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat(locale, options);
        dateTimeFormatters.set(key, formatter);
    }
    return formatter;
}

export interface TimeSeparatorLabel {
    /** "Today", "Yesterday", "Friday", "Sep 12" or "Sep 12, 2025". */
    day: string;
    /** "11:40 AM" in the viewer's locale. */
    time: string;
}

export function formatTimeSeparator(time: number, options: { locale: string; now: number }): TimeSeparatorLabel {
    const { locale, now } = options;
    // Round so a DST shift inside the range still counts whole days.
    const daysAgo = Math.round((startOfDay(now) - startOfDay(time)) / DAY_MS);
    let day: string;
    if (daysAgo === 0 || daysAgo === 1) {
        const relative = relativeDayFormatter(locale).format(-daysAgo, 'day');
        day = relative.charAt(0).toLocaleUpperCase(locale) + relative.slice(1);
    } else if (daysAgo > 1 && daysAgo < 7) {
        day = dateTimeFormatter(locale, { weekday: 'long' }).format(time);
    } else if (new Date(time).getFullYear() === new Date(now).getFullYear()) {
        day = dateTimeFormatter(locale, { month: 'short', day: 'numeric' }).format(time);
    } else {
        day = dateTimeFormatter(locale, { year: 'numeric', month: 'short', day: 'numeric' }).format(time);
    }
    return { day, time: dateTimeFormatter(locale, { hour: 'numeric', minute: '2-digit' }).format(time) };
}
