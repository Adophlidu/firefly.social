import { eveApiFetch } from '#/providers/firefly/agent/EveApi.js';

/** Same rules as the agent's `agent/lib/memoryStore.ts` schemas. */
export const MEMORY_KEY_PATTERN = /^[a-z0-9_.-]{1,80}$/;
export const MEMORY_VALUE_MAX_LENGTH = 4000;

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

/** Creates or overwrites one memory. Live on the caller's next message. */
export function putChatMemory(key: string, value: string): Promise<{ memory: ChatMemory }> {
    return eveApiFetch(`/api/memories/${encodeURIComponent(key)}`, {
        method: 'PUT',
        body: JSON.stringify({ value }),
    });
}

/** Idempotent: a key that was never there still succeeds. */
export function deleteChatMemory(key: string): Promise<{ key: string; deleted: boolean }> {
    return eveApiFetch(`/api/memories/${encodeURIComponent(key)}`, { method: 'DELETE' });
}
