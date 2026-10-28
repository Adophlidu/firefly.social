import { describe, expect, it } from 'vitest';

import {
    CHAT_MODEL_IDS,
    DEFAULT_CHAT_MODEL_ID,
    isChatModelId,
    parseChatModelId,
    resolveChatModelIdForTier,
} from '#/lib/models.js';

describe('models', () => {
    it('uses the backend allowlist keys as ids', () => {
        expect(CHAT_MODEL_IDS).toEqual({
            sol: 'openrouter-openai/gpt-6-sol',
            luna: 'openrouter-openai/gpt-6-luna',
            deepseekFlash: 'openrouter-deepseek/deepseek-v4-flash-0731',
        });
        expect(DEFAULT_CHAT_MODEL_ID).toBe(CHAT_MODEL_IDS.sol);
    });

    it('accepts allowlist keys and rejects display names as current ids', () => {
        expect(isChatModelId(CHAT_MODEL_IDS.luna)).toBe(true);
        expect(isChatModelId('Luna')).toBe(false);
        expect(isChatModelId('openai/gpt-6-luna:online')).toBe(false);
    });

    it('parses legacy display names onto the matching allowlist key', () => {
        expect(parseChatModelId('Terra')).toBe(CHAT_MODEL_IDS.sol);
        expect(parseChatModelId('Luna')).toBe(CHAT_MODEL_IDS.luna);
        expect(parseChatModelId('DeepSeek V4 Flash')).toBe(CHAT_MODEL_IDS.deepseekFlash);
        expect(parseChatModelId(CHAT_MODEL_IDS.deepseekFlash)).toBe(CHAT_MODEL_IDS.deepseekFlash);
        expect(parseChatModelId('not-a-real-model')).toBeNull();
    });

    it('maps the retired GPT-5.6 keys onto their GPT-6 replacements', () => {
        expect(parseChatModelId('openrouter-openai/gpt-5.6-terra')).toBe(CHAT_MODEL_IDS.sol);
        expect(parseChatModelId('openrouter-openai/gpt-5.6-luna')).toBe(CHAT_MODEL_IDS.luna);
    });

    it('maps each default-model tier from the settings onto a model', () => {
        expect(resolveChatModelIdForTier('smart')).toBe(CHAT_MODEL_IDS.sol);
        expect(resolveChatModelIdForTier('balanced')).toBe(CHAT_MODEL_IDS.luna);
        expect(resolveChatModelIdForTier('flash')).toBe(CHAT_MODEL_IDS.deepseekFlash);
    });
});
