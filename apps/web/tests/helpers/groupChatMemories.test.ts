import { describe, expect, it } from 'vitest';

import { groupChatMemories } from '#/helpers/groupChatMemories.js';
import { type ChatMemory, type MemoryCategory } from '#/providers/firefly/agent/ChatMemoriesApi.js';

const categories: MemoryCategory[] = ['profile', 'preferences', 'trading', 'interests', 'other'];

function memory(partial: Partial<ChatMemory> & Pick<ChatMemory, 'key'>): ChatMemory {
    return {
        value: partial.value ?? partial.key,
        category: partial.category ?? 'other',
        tag: partial.tag === undefined ? null : partial.tag,
        updatedAt: partial.updatedAt ?? '2026-11-02T00:00:00.000Z',
        ...partial,
    };
}

describe('groupChatMemories', () => {
    it('groups by categories order and skips empty categories', () => {
        const groups = groupChatMemories(
            [
                memory({ key: 'chain', category: 'trading', tag: 'chains', updatedAt: '2026-11-02T02:00:00.000Z' }),
                memory({ key: 'name', category: 'profile', tag: 'identity', updatedAt: '2026-11-02T01:00:00.000Z' }),
            ],
            categories,
        );

        expect(groups.map((group) => group.category)).toEqual(['profile', 'trading']);
    });

    it('groups tags newest-first and keeps memories newest-first within a tag', () => {
        const groups = groupChatMemories(
            [
                memory({ key: 'airport', category: 'profile', tag: 'travel', updatedAt: '2026-11-02T03:00:00.000Z' }),
                memory({ key: 'wallet', category: 'profile', tag: 'wallets', updatedAt: '2026-11-02T02:00:00.000Z' }),
                memory({ key: 'route', category: 'profile', tag: 'travel', updatedAt: '2026-11-02T01:00:00.000Z' }),
            ],
            categories,
        );

        expect(groups).toHaveLength(1);
        expect(groups[0].tags.map((tag) => tag.tag)).toEqual(['travel', 'wallets']);
        expect(groups[0].tags[0].memories.map((row) => row.key)).toEqual(['airport', 'route']);
        expect(groups[0].tags[0].updatedAt).toBe('2026-11-02T03:00:00.000Z');
    });

    it('puts null-tag memories after tag groups', () => {
        const groups = groupChatMemories(
            [
                memory({ key: 'orphan', category: 'preferences', tag: null, updatedAt: '2026-11-02T04:00:00.000Z' }),
                memory({
                    key: 'lang',
                    category: 'preferences',
                    tag: 'language',
                    updatedAt: '2026-11-02T01:00:00.000Z',
                }),
            ],
            categories,
        );

        expect(groups[0].tags.map((tag) => tag.tag)).toEqual(['language']);
        expect(groups[0].untagged.map((row) => row.key)).toEqual(['orphan']);
    });

    it('folds an unknown category id into other', () => {
        const groups = groupChatMemories(
            [memory({ key: 'x', category: 'mystery' as MemoryCategory, tag: 'a' })],
            categories,
        );

        expect(groups).toEqual([
            {
                category: 'other',
                tags: [{ tag: 'a', memories: [expect.objectContaining({ key: 'x' })], updatedAt: expect.any(String) }],
                untagged: [],
            },
        ]);
    });

    it('returns an empty list when there are no memories', () => {
        expect(groupChatMemories([], categories)).toEqual([]);
    });
});
