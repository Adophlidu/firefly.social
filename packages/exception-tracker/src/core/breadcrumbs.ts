import { redactAndTruncate, truncateValue } from '#/helpers/scrub.js';

export type BreadcrumbType =
    | 'navigation'
    | 'fetch'
    | 'xhr'
    | 'query'
    | 'mutation'
    | 'console'
    | 'click'
    | 'manual'
    | 'error';

export type BreadcrumbLevel = 'debug' | 'info' | 'warning' | 'error';

export interface Breadcrumb {
    type: BreadcrumbType;
    category?: string;
    message?: string;
    level?: BreadcrumbLevel;
    /** ISO 8601 timestamp (added automatically when omitted). */
    timestamp: string;
    /** Free-form metadata; values are stringified + truncated, sensitive keys redacted. */
    data?: Record<string, unknown>;
}

/** Keys whose values are redacted from breadcrumb `data` (PII / secret risk). */
const SENSITIVE_DATA_KEY = /(token|secret|password|authorization|auth|cookie|api[-_]?key)/i;

/** Defensive byte budget for the breadcrumb payload (sendBeacon allows 64 KB total). */
const REPORT_BUDGET_BYTES = 32_000;

/** Default cap; overridden by configureBreadcrumbs({ max }). */
const DEFAULT_MAX = 50;

let buffer: Breadcrumb[] = [];
let maxBreadcrumbs = DEFAULT_MAX;
let breadcrumbEnabled = true;

function nowIso(): string {
    return new Date().toISOString();
}

/** Redact sensitive keys + truncate each value of a `data` record. */
function scrubData(data: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data)) {
        const key = truncateValue(k, 100);
        out[key] = SENSITIVE_DATA_KEY.test(k) ? '[REDACTED]' : redactAndTruncate(v, 500);
    }

    return out;
}

export interface BreadcrumbConfig {
    enabled?: boolean;
    max?: number;
}

/** Configure the breadcrumb store. Safe to call repeatedly; trims to a new cap. */
export function configureBreadcrumbs(options?: BreadcrumbConfig): void {
    if (options?.enabled !== undefined) {
        breadcrumbEnabled = options.enabled;
    }
    if (options?.max !== undefined && Number.isFinite(options.max) && options.max > 0) {
        maxBreadcrumbs = Math.floor(options.max);

        while (buffer.length > maxBreadcrumbs) buffer.shift();
    }
}

/** Append a breadcrumb. Oldest entries are dropped once the cap is exceeded. No-op when disabled. */
export function addBreadcrumb(crumb: Omit<Breadcrumb, 'timestamp'> & { timestamp?: string }): void {
    if (!breadcrumbEnabled) return;
    const entry: Breadcrumb = {
        type: crumb.type,
        timestamp: crumb.timestamp ?? nowIso(),
    };
    if (crumb.category) entry.category = truncateValue(crumb.category, 100);
    if (crumb.message) entry.message = redactAndTruncate(crumb.message, 500);
    if (crumb.level) entry.level = crumb.level;
    if (crumb.data) entry.data = scrubData(crumb.data);

    buffer.push(entry);

    while (buffer.length > maxBreadcrumbs) buffer.shift();
}

/** Copy of the current breadcrumb trail (newest last). Does not drain the buffer. */
export function getBreadcrumbs(): Breadcrumb[] {
    return buffer.slice();
}

/**
 * Copy of the trail trimmed to a byte budget, dropping oldest entries first.
 * Used by reportException so a large trail never blows the sendBeacon payload.
 */
export function getBreadcrumbsForReport(maxBytes = REPORT_BUDGET_BYTES): Breadcrumb[] {
    const all = buffer.slice();
    if (JSON.stringify(all).length <= maxBytes) return all;

    while (all.length > 0 && JSON.stringify(all).length > maxBytes) {
        all.shift();
    }

    return all;
}

/** Clear the breadcrumb trail. */
export function clearBreadcrumbs(): void {
    buffer = [];
}
