'use server';

import { revalidatePath } from 'next/cache.js';

import { RefreshPagesCacheInput } from '#/schemas/RefreshPagesCache.js';

/**
 * Revalidates the caller's own profile pages after signup. The action is a public endpoint,
 * so anything that is not a small list of profile paths is dropped without touching the cache.
 */
export async function refreshPagesCache(paths: string[], type: 'layout') {
    const input = RefreshPagesCacheInput.safeParse({ paths, type });
    if (!input.success) return;

    for (const path of input.data.paths) {
        revalidatePath(path, input.data.type);
    }
}
