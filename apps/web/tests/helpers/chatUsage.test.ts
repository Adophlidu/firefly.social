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
    it('maps provider model ids to the picker families', () => {
        expect(resolveChatModelFamily('openai/gpt-6.1-sol:online')).toBe(ChatModelFamily.Smart);
        expect(resolveChatModelFamily('openai/gpt-5.6-terra')).toBe(ChatModelFamily.Smart);
        expect(resolveChatModelFamily('openrouter-openai/gpt-6-luna')).toBe(ChatModelFamily.Balanced);
        expect(resolveChatModelFamily('deepseek/deepseek-v4-flash-0731:online')).toBe(ChatModelFamily.Flash);
    });

    it('returns null for unknown or missing ids', () => {
        expect(resolveChatModelFamily('anthropic/some-model')).toBeNull();
        expect(resolveChatModelFamily('acme/solar-1')).toBeNull();
        expect(resolveChatModelFamily(null)).toBeNull();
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
