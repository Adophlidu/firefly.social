import type { ChatMemory, MemoryCategory } from '#/providers/firefly/agent/ChatMemoriesApi.js';

/** Fallback when the server sends an id this build does not know. */
const FALLBACK_CATEGORY: MemoryCategory = 'other';

/** `risk_profile` / `main-chain` → `Risk Profile` / `Main Chain` for list row titles. */
export function formatMemoryTagTitle(tag: string): string {
    return tag
        .split(/[_-]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

/** Join memory values for the CC-style tag row summary. */
export function summarizeMemoryTagValues(memories: readonly ChatMemory[]): string {
    return memories.map((memory) => memory.value).join(' · ');
}

const KNOWN_CATEGORIES = new Set<string>(['profile', 'preferences', 'trading', 'interests', 'other']);

export interface ChatMemoryTagGroup {
    readonly tag: string;
    readonly memories: readonly ChatMemory[];
    /** Newest `updatedAt` among the group's memories (ISO). */
    readonly updatedAt: string;
}

export interface ChatMemoryCategoryGroup {
    readonly category: MemoryCategory;
    readonly tags: readonly ChatMemoryTagGroup[];
    /** Unfiled (`tag: null`) memories, after the tag groups, newest first. */
    readonly untagged: readonly ChatMemory[];
}

function resolveCategory(category: string): MemoryCategory {
    return KNOWN_CATEGORIES.has(category) ? (category as MemoryCategory) : FALLBACK_CATEGORY;
}

/**
 * Groups memories for the Memory settings list: by `categories` order, then by
 * tag (newest group first). Empty categories are omitted. Unknown category
 * ids fold into `other`. Untagged rows sit after tag groups within a category.
 */
export function groupChatMemories(
    memories: readonly ChatMemory[],
    categories: readonly MemoryCategory[],
): ChatMemoryCategoryGroup[] {
    const byCategory = new Map<MemoryCategory, ChatMemory[]>();

    for (const memory of memories) {
        const category = resolveCategory(memory.category);
        const list = byCategory.get(category);
        if (list) list.push(memory);
        else byCategory.set(category, [memory]);
    }

    // Prefer the server's order; append any known bucket that somehow arrived
    // with memories but was missing from `categories` (defensive).
    const order: MemoryCategory[] = [];
    const seen = new Set<MemoryCategory>();
    for (const id of categories) {
        const category = resolveCategory(id);
        if (seen.has(category)) continue;
        seen.add(category);
        order.push(category);
    }
    for (const category of byCategory.keys()) {
        if (seen.has(category)) continue;
        order.push(category);
    }

    const groups: ChatMemoryCategoryGroup[] = [];

    for (const category of order) {
        const rows = byCategory.get(category);
        if (!rows || rows.length === 0) continue;

        const tagOrder: string[] = [];
        const byTag = new Map<string, ChatMemory[]>();
        const untagged: ChatMemory[] = [];

        for (const memory of rows) {
            if (memory.tag === null) {
                untagged.push(memory);
                continue;
            }
            const list = byTag.get(memory.tag);
            if (list) {
                list.push(memory);
            } else {
                tagOrder.push(memory.tag);
                byTag.set(memory.tag, [memory]);
            }
        }

        // Server list is newest-first overall; first sight of a tag is its newest
        // memory, so `tagOrder` is already newest-group-first.
        const tags: ChatMemoryTagGroup[] = tagOrder.map((tag) => {
            const tagMemories = byTag.get(tag) ?? [];
            return {
                tag,
                memories: tagMemories,
                updatedAt: tagMemories[0]?.updatedAt ?? '',
            };
        });

        groups.push({ category, tags, untagged });
    }

    return groups;
}
