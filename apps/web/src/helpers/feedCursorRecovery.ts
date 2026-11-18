import { findLastIndex } from 'lodash-es';

import { FetchError } from '#/constants/error.js';

const CURSOR_EXPIRED_CODE = 2800;
// Backends older than the 2800 code answer an expired cursor with a plain 400 and this exact text.
const LEGACY_CURSOR_EXPIRED_MESSAGE = 'Cursor expired or invalid; refresh without cursor';

/** A feed page fetched without a cursor because the paging session behind the previous cursor expired. */
export type RestartedFeedPage<T> = T & { restarted?: true };

/**
 * True when a Firefly feed rejected the cursor because its paging session expired. Other 400s
 * (bad params, malformed or out-of-scope cursor) are real errors and stay false.
 */
export function isFeedCursorExpiredError(error: unknown): boolean {
    if (!(error instanceof FetchError) || error.status !== 400) return false;

    let body: unknown;
    try {
        body = JSON.parse(error.text);
    } catch {
        return false;
    }

    if (!body || typeof body !== 'object') return false;

    const { code, error: messages } = body as { code?: unknown; error?: unknown };
    if (code === CURSOR_EXPIRED_CODE) return true;
    return (
        code === 400 &&
        Array.isArray(messages) &&
        messages.length === 1 &&
        messages[0] === LEGACY_CURSOR_EXPIRED_MESSAGE
    );
}

/**
 * Loads one feed page. When a load-more request finds its cursor expired, the first page is requested
 * once instead and returned marked `restarted`, so the list can replace itself with it rather than
 * append it. A first-page request never recovers, and a failed recovery throws like any failed request.
 */
export async function fetchFeedPageWithCursorRecovery<T extends object>(
    cursor: string,
    fetchPage: (cursor: string) => Promise<T>,
): Promise<RestartedFeedPage<T>> {
    try {
        return await fetchPage(cursor);
    } catch (error) {
        if (!cursor || !isFeedCursorExpiredError(error)) throw error;
        const firstPage = await fetchPage('');
        return { ...firstPage, restarted: true };
    }
}

/** Drops the pages loaded before the latest restart, so a restarted first page is never shown appended. */
export function selectPagesAfterRestart<T extends object>(pages: Array<RestartedFeedPage<T>>) {
    const index = findLastIndex(pages, (page) => !!page.restarted);
    return index > 0 ? pages.slice(index) : pages;
}
