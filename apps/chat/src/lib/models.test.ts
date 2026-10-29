import { describe, expect, it } from 'vitest';

import {
    CHAT_MODEL_IDS,
    DEFAULT_CHAT_MODEL_ID,
    isChatModelId,
    parseChatModelId,
    resolveChatModelIdForTier,
} from '#/lib/models.js';

describe('models', () => {
    it('sends stable product tiers without provider identities', () => {
        expect(CHAT_MODEL_IDS).toEqual({ smart: 'smart', balanced: 'balanced', flash: 'flash' });
        expect(DEFAULT_CHAT_MODEL_ID).toBe('smart');
    });

    it('accepts only the three tiers as current ids', () => {
        for (const tier of ['smart', 'balanced', 'flash']) expect(isChatModelId(tier)).toBe(true);

        expect(isChatModelId('unknown')).toBe(false);
        expect(isChatModelId('default')).toBe(false);
    });

    it('uses Smart for default and rejects obsolete preferences', () => {
        expect(parseChatModelId('default')).toBe('smart');
        expect(parseChatModelId('balanced')).toBe('balanced');
        expect(parseChatModelId('retired-provider/model')).toBeNull();
    });

    it('maps the settings tiers directly onto request ids', () => {
        for (const tier of ['smart', 'balanced', 'flash'] as const) {
            expect(resolveChatModelIdForTier(tier)).toBe(tier);
        }
    });
});
