import { eveApiFetch } from '#/providers/firefly/agent/EveApi.js';

/** Fixed top-level buckets the agent files memories under; display order comes from the API. */
export type MemoryCategory = 'profile' | 'preferences' | 'trading' | 'interests' | 'other';

/** One fact the agent keeps about the caller across conversations. */
export interface ChatMemory {
    readonly key: string;
    readonly value: string;
    readonly category: MemoryCategory;
    /** Topic group several memories share; null when unfiled (HTTP create or pre-tag row). */
    readonly tag: string | null;
    readonly updatedAt: string;
}

export interface ChatMemoriesResult {
    readonly memories: readonly ChatMemory[];
    readonly count: number;
    /** The per-user cap; a new key past it is refused with 409. */
    readonly limit: number;
    /** Category ids in display order; group the list by these rather than a hardcoded copy. */
    readonly categories: readonly MemoryCategory[];
}

export function listChatMemories(): Promise<ChatMemoriesResult> {
    return eveApiFetch('/api/memories');
}

/** Idempotent: a key that was never there still succeeds. */
export function deleteChatMemory(key: string): Promise<{ key: string; deleted: boolean }> {
    return eveApiFetch(`/api/memories/${encodeURIComponent(key)}`, { method: 'DELETE' });
}
