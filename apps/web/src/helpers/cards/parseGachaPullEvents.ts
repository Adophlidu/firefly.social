import type { GachaPullDraw, GachaPullResult, GachaStreamEvent } from '@dimensiondev/renaiss/types';

import { FireflyApiDataError } from '#/constants/error.js';

/** The pull resolved without draws (`missing`) or with a different number than was pulled (`count`). */
export class GachaPullResultError extends Error {
    override name = 'GachaPullResultError';

    constructor(
        public reason: 'missing' | 'count',
        message: string,
    ) {
        super(message);
    }
}

/**
 * Session reasons after which the pull may still have gone through: the request may have reached
 * Renaiss without an answer (`submission_unknown`), the upstream stream ended before the reveal
 * (`incomplete_stream`), or the session never settled within our polling window (`session_timeout`).
 */
const PENDING_SESSION_REASONS = new Set(['submission_unknown', 'incomplete_stream', 'session_timeout']);

/**
 * A pull session that ended `failed` or never settled. `reason` is the session `error` (or
 * `session_timeout`); the upstream error event, when the session carried one, supplies the message
 * and `data.code`, otherwise `data.code` is the reason itself.
 */
export class GachaPullSessionError extends FireflyApiDataError {
    override name = 'GachaPullSessionError';

    constructor(
        public reason: string,
        cause?: FireflyApiDataError | null,
    ) {
        super(cause?.message ?? reason, cause?.code, cause?.dataCode ? cause.data : { code: reason });
    }

    /** The pull may still have gone through; reconcile through the pull history. */
    get isPending() {
        return PENDING_SESSION_REASONS.has(this.reason);
    }
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
    return !!value && typeof value === 'object' && !Array.isArray(value);
}

function toText(value: unknown): string | null {
    if (typeof value === 'string') return value || null;
    if (typeof value === 'number' || typeof value === 'bigint') return String(value);
    return null;
}

/**
 * The payload that carries `status` / `draws`: `data`, or `data.data` when the server wraps it
 * (`{ event, data }` envelopes, or a nested `data` with the status or the draws).
 */
function getEventPayload(event: GachaStreamEvent): UnknownRecord | null {
    if (!isRecord(event.data)) return null;
    const inner = event.data.data;
    if (isRecord(inner) && ('status' in inner || 'draws' in inner || typeof event.data.event === 'string')) {
        return inner;
    }
    return event.data;
}

/** The event name, or the `event` / `type` field of the data for unnamed (`message`) events. */
function getEventName(event: GachaStreamEvent): string {
    if (event.event && event.event !== 'message') return event.event;
    if (!isRecord(event.data)) return event.event ?? '';
    return toText(event.data.event) ?? toText(event.data.type) ?? event.event ?? '';
}

/** Names of the event that carries the draws. */
const COMPLETE_EVENT_NAMES = new Set(['complete', 'draws_resolved', 'GACHA_V3_DRAW_RESOLVED']);

/**
 * The event that carries the draws: v2 `draws_resolved` (`status: 'RESOLVED'`), v3
 * `GACHA_V3_DRAW_RESOLVED`, or the legacy `complete` event (`status: 'complete'`).
 */
export function isGachaCompleteEvent(event: GachaStreamEvent): boolean {
    if (COMPLETE_EVENT_NAMES.has(getEventName(event))) return true;
    const status = getEventPayload(event)?.status;
    return status === 'complete' || status === 'RESOLVED';
}

/** Event names the v2 stream uses for a pull it gave up on (`pull_failed` since 2026-10-12). */
const FAILED_EVENT_NAMES = new Set(['error', 'failed', 'pull_failed']);

/**
 * The error an event reports, or `null`. An event is an error when it is named `error` or
 * `pull_failed`, its status is `error`, or it carries a non-zero numeric `code`. The upstream reason
 * (`INSUFFICIENT_ALLOWANCE`, `GACHA_STREAM_FAILED` …) travels as `data.code` so the flow can tell a
 * rejection from a pull that may still be processing.
 */
export function getGachaStreamEventError(event: GachaStreamEvent): FireflyApiDataError | null {
    const payload = getEventPayload(event);
    const numericCode = typeof payload?.code === 'number' ? payload.code : undefined;
    const isError =
        FAILED_EVENT_NAMES.has(getEventName(event)) ||
        payload?.status === 'error' ||
        (numericCode !== undefined && numericCode !== 0);
    if (!isError) return null;

    const message =
        toText(payload?.message) ??
        (Array.isArray(payload?.error) ? toText(payload.error[0]) : toText(payload?.error)) ??
        (typeof event.data === 'string' ? event.data || null : null) ??
        'Gacha pull failed.';
    // The upstream reason (`GACHA_STREAM_FAILED` …) may sit on the payload itself or under `data`.
    const detail = isRecord(payload?.data) ? payload.data : typeof payload?.code === 'string' ? payload : undefined;
    return new FireflyApiDataError(message, numericCode, detail);
}

/**
 * Flattens a draw into a `GachaPullDraw`. Ids come from the draw itself; the card fields may nest
 * under `collectible` (v2: `name`, `frontImageUrl`, `imageUrl`, `tier`).
 */
export function normalizeGachaDraw(raw: unknown): GachaPullDraw | null {
    if (!isRecord(raw)) return null;
    const source: UnknownRecord = isRecord(raw.collectible) ? { ...raw, ...raw.collectible } : raw;

    return {
        tokenId: toText(raw.tokenId) ?? toText(source.tokenId),
        checkoutId: toText(raw.checkoutId) ?? toText(source.checkoutId),
        settlementId: toText(raw.settlementId) ?? toText(source.settlementId),
        name: toText(source.cardName) ?? toText(source.name),
        cardNumber: toText(source.cardNumber) ?? toText(source.itemId),
        setName: toText(source.setName),
        tier: toText(source.tier),
        frontImageUrl: toText(source.frontImageUrl) ?? toText(source.imageUrl),
        backImageUrl: toText(source.backImageUrl),
    };
}

function getDrawKey(draw: GachaPullDraw) {
    return draw.checkoutId ?? draw.tokenId ?? draw.settlementId;
}

/** The last error event of a pull session's events, or `null`. */
export function findGachaPullEventError(events: readonly GachaStreamEvent[]): FireflyApiDataError | null {
    let found: FireflyApiDataError | null = null;
    for (const event of events) found = getGachaStreamEventError(event) ?? found;

    return found;
}

/** The v2 `permitFundTxHash` any event carried (`payment_confirmed`, `draws_resolved` …), or `null`. */
export function getGachaPullPermitFundTxHash(events: readonly GachaStreamEvent[]): string | null {
    for (const event of events) {
        const hash = toText(getEventPayload(event)?.permitFundTxHash);
        if (hash) return hash;
    }

    return null;
}

/**
 * Collects the draws from every resolved (`draws_resolved`, `GACHA_V3_DRAW_RESOLVED`, `complete`)
 * event of a pull session. Draws are deduped by `checkoutId ?? tokenId ?? settlementId`, and the
 * count must equal the pulled quantity. `txHashes` gathers the legacy `txHashes` and the v2
 * `permitFundTxHash` of any event.
 */
export function parseGachaPullEvents(events: readonly GachaStreamEvent[], quantity: number): GachaPullResult {
    const draws: GachaPullDraw[] = [];
    const seen = new Set<string>();
    const txHashes = new Set<string>();
    let checkoutId: string | null = null;

    for (const event of events) {
        const payload = getEventPayload(event);
        if (!payload) continue;
        const permitFundTxHash = toText(payload.permitFundTxHash);
        if (permitFundTxHash) txHashes.add(permitFundTxHash);
        if (!isGachaCompleteEvent(event)) continue;

        for (const raw of Array.isArray(payload.draws) ? payload.draws : []) {
            const draw = normalizeGachaDraw(raw);
            if (!draw) continue;
            const key = getDrawKey(draw);
            if (key) {
                if (seen.has(key)) continue;
                seen.add(key);
            }
            draws.push(draw);
        }

        if (Array.isArray(payload.txHashes)) {
            for (const hash of payload.txHashes) {
                const text = toText(hash);
                if (text) txHashes.add(text);
            }
        }
        checkoutId = toText(payload.checkoutId) ?? checkoutId;
    }

    if (!draws.length) throw new GachaPullResultError('missing', 'The pull finished without any card.');
    if (draws.length !== quantity) {
        throw new GachaPullResultError('count', `Expected ${quantity} card(s) but received ${draws.length}.`);
    }

    return { draws, txHashes: [...txHashes], checkoutId };
}
