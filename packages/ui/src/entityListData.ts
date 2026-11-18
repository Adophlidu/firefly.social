/**
 * Parser for `@firefly/entity-list`. The payload carries what the rows render,
 * copied by the model from a tool result; re-validate everything, never trust it.
 */

import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

import { parseFireflyLinkUrl, resolveFireflyLinkHref } from '#/fireflyLinkData.js';

export type EntityListTrend = 'up' | 'down' | 'neutral';

export interface EntityListItem {
    name: string;
    href?: string;
    image?: string;
    subtitle?: string;
    value?: string;
    change?: string;
    trend?: EntityListTrend;
}

export interface EntityListData {
    items: EntityListItem[];
    title?: string;
    ranked: boolean;
}

const MAX_ITEMS = 10;
const MAX_URL = 2048;
const MAX_NAME = 80;
const MAX_SUBTITLE = 80;
const MAX_VALUE = 24;
const MAX_CHANGE = 16;
const MAX_TITLE = 80;

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function toText(value: unknown, max: number): string | undefined {
    if (typeof value !== 'string') return undefined;
    const text = value.trim();
    if (!text) return undefined;
    return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

function toImageUrl(value: unknown): string | undefined {
    if (typeof value !== 'string' || value.length > MAX_URL) return undefined;
    try {
        return new URL(value).protocol === 'https:' ? value : undefined;
    } catch {
        return undefined;
    }
}

/** Only firefly.social pages the chat recognises; anything else drops the link, not the row. */
function toHref(value: unknown): string | undefined {
    if (typeof value !== 'string' || value.length > MAX_URL) return undefined;
    const target = parseFireflyLinkUrl(value);
    return target ? resolveFireflyLinkHref(target, SITE_URL_OFFICIAL) : undefined;
}

function toTrend(value: unknown): EntityListTrend | undefined {
    return value === 'up' || value === 'down' || value === 'neutral' ? value : undefined;
}

export function parseEntityListPayload(payload: Record<string, unknown>): EntityListData | null {
    if (!Array.isArray(payload.items)) return null;
    const items: EntityListItem[] = [];
    for (const item of payload.items) {
        if (items.length >= MAX_ITEMS) break;
        if (!isPlainObject(item)) continue;
        const name = toText(item.name, MAX_NAME);
        if (!name) continue;
        items.push({
            name,
            href: toHref(item.href),
            image: toImageUrl(item.image),
            subtitle: toText(item.subtitle, MAX_SUBTITLE),
            value: toText(item.value, MAX_VALUE),
            change: toText(item.change, MAX_CHANGE),
            trend: toTrend(item.trend),
        });
    }
    if (!items.length) return null;
    return { items, title: toText(payload.title, MAX_TITLE), ranked: payload.ranked === true };
}
