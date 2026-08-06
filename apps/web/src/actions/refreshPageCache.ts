'use server';

import { revalidatePath } from 'next/cache.js';

export async function refreshPageCache(path: string, type: 'page' | 'layout') {
    revalidatePath(path, type);
}

export async function refreshPagesCache(paths: string[], type: 'page' | 'layout') {
    for (const path of paths) {
        revalidatePath(path, type);
    }
}
