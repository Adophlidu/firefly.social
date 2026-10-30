import { eveApiFetch } from '#/providers/firefly/agent/EveApi.js';

/** One fact the agent keeps about the caller across conversations. */
export interface ChatMemory {
    readonly key: string;
    readonly value: string;
    readonly updatedAt: string;
}

export interface ChatMemoriesResult {
    readonly memories: readonly ChatMemory[];
    readonly count: number;
    /** The per-user cap; a new key past it is refused with 409. */
    readonly limit: number;
}

export function listChatMemories(): Promise<ChatMemoriesResult> {
    return eveApiFetch('/api/memories');
}

/** Idempotent: a key that was never there still succeeds. */
export function deleteChatMemory(key: string): Promise<{ key: string; deleted: boolean }> {
    return eveApiFetch(`/api/memories/${encodeURIComponent(key)}`, { method: 'DELETE' });
}
