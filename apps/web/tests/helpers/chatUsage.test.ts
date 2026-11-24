import { describe, expect, it } from 'vitest';

import { ChatModelFamily, resolveChatModelFamily, summarizeChatUsage } from '#/helpers/chatUsage.js';

const row = (modelId: string | null, inputTokens: number, outputTokens: number) => ({
    modelId,
    inputTokens,
    outputTokens,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
});

describe('resolveChatModelFamily', () => {
    it('maps stable tiers to the picker families', () => {
        expect(resolveChatModelFamily('smart')).toBe(ChatModelFamily.Smart);
        expect(resolveChatModelFamily('balanced')).toBe(ChatModelFamily.Balanced);
        expect(resolveChatModelFamily('flash')).toBe(ChatModelFamily.Flash);
        expect(resolveChatModelFamily('uncensored')).toBe(ChatModelFamily.Uncensored);
    });

    it('uses Smart for default, unknown or missing ids', () => {
        for (const id of ['default', 'unknown', null]) {
            expect(resolveChatModelFamily(id)).toBe(ChatModelFamily.Smart);
        }
    });
});

describe('summarizeChatUsage', () => {
    it('sums input plus output and sorts models by spend', () => {
        const summary = summarizeChatUsage([row('a', 10, 5), row('b', 100, 20), row(null, 0, 0)]);
        expect(summary.totalTokens).toBe(135);
        expect(summary.rows.map((r) => r.modelId)).toEqual(['b', 'a']);
    });

    it('is empty for no usage', () => {
        expect(summarizeChatUsage([])).toEqual({ totalTokens: 0, rows: [] });
    });
});
