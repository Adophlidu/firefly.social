import { describe, expect, it } from 'vitest';

import { CHAT_MODEL_IDS, DEFAULT_CHAT_MODEL_ID, isChatModelId, parseChatModelId } from '#/lib/models.js';

describe('models', () => {
    it('uses the backend allowlist keys as ids', () => {
        expect(CHAT_MODEL_IDS).toEqual({
            terra: 'openrouter-openai/gpt-5.6-terra',
            luna: 'openrouter-openai/gpt-5.6-luna',
            deepseekFlash: 'openrouter-deepseek/deepseek-v4-flash-0731',
        });
        expect(DEFAULT_CHAT_MODEL_ID).toBe(CHAT_MODEL_IDS.terra);
    });

    it('accepts allowlist keys and rejects display names as current ids', () => {
        expect(isChatModelId(CHAT_MODEL_IDS.luna)).toBe(true);
        expect(isChatModelId('Luna')).toBe(false);
        expect(isChatModelId('openai/gpt-5.6-luna:online')).toBe(false);
    });

    it('parses legacy display names onto the matching allowlist key', () => {
        expect(parseChatModelId('Terra')).toBe(CHAT_MODEL_IDS.terra);
        expect(parseChatModelId('Luna')).toBe(CHAT_MODEL_IDS.luna);
        expect(parseChatModelId('DeepSeek V4 Flash')).toBe(CHAT_MODEL_IDS.deepseekFlash);
        expect(parseChatModelId(CHAT_MODEL_IDS.deepseekFlash)).toBe(CHAT_MODEL_IDS.deepseekFlash);
        expect(parseChatModelId('not-a-real-model')).toBeNull();
    });
});
