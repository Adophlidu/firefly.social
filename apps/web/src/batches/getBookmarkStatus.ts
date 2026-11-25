import type { BookmarkType, FireflyPlatform } from '@dimensiondev/enums';
import { chunk } from 'lodash-es';

import { getFireflyBookmarksByIds } from '#/providers/firefly/endpoint/getFireflyBookmarkIds.js';

export interface BookmarkStatus {
    status: boolean;
    id: string;
}

interface Pending {
    id: string;
    resolve: (value: BookmarkStatus | null) => void;
    reject: (reason: unknown) => void;
}

const WAIT_MS = 30;
const BATCH_SIZE = 30;

const queues = new Map<string, { platform: FireflyPlatform; postType?: BookmarkType; items: Pending[] }>();

async function flush(key: string) {
    const queue = queues.get(key);
    queues.delete(key);
    if (!queue) return;

    const ids = [...new Set(queue.items.map((item) => item.id))];
    await Promise.all(
        chunk(ids, BATCH_SIZE).map(async (batch) => {
            const waiting = queue.items.filter((item) => batch.includes(item.id));
            try {
                const list = await getFireflyBookmarksByIds(queue.platform, batch, queue.postType);
                for (const item of waiting) {
                    const lowerCaseId = item.id.toLowerCase();
                    const matched = list.find(
                        (x) => x.post_id.toLowerCase() === lowerCaseId && x.has_book_marked === true,
                    );
                    item.resolve(matched ? { status: matched.has_book_marked, id: matched.post_id } : null);
                }
            } catch (error) {
                // Reject (not resolve as "not bookmarked") so the query keeps its retry rules.
                for (const item of waiting) item.reject(error);
            }
        }),
    );
}

/** Bookmark status of one post; calls within 30ms share one `/v1/bookmark/query/ids` request. */
export function getBookmarkStatus(platform: FireflyPlatform, id: string, postType?: BookmarkType) {
    return new Promise<BookmarkStatus | null>((resolve, reject) => {
        const key = `${platform}:${postType ?? ''}`;
        let queue = queues.get(key);
        if (!queue) {
            queue = { platform, postType, items: [] };
            queues.set(key, queue);
            setTimeout(() => flush(key), WAIT_MS);
        }
        queue.items.push({ id, resolve, reject });
    });
}
