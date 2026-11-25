import { describe, expect, test } from 'vitest';

import { type ChatPageContextKind, getAskChatHeading, getAskChatPresets } from '#/helpers/getAskChatPresets.js';

const KINDS: ChatPageContextKind[] = [
    'post',
    'profile',
    'channel',
    'token',
    'wallet',
    'predictionEvent',
    'predictionTrader',
    'article',
    'perps',
    'ownProfile',
];

describe('getAskChatPresets', () => {
    test.each(KINDS)('offers three distinct questions for %s', (kind) => {
        const presets = getAskChatPresets(kind);
        expect(presets).toHaveLength(3);
        expect(new Set(presets).size).toBe(3);
        for (const preset of presets) expect(preset.trim()).not.toBe('');
    });

    test('keeps the existing questions', () => {
        expect(getAskChatPresets('post')).toEqual([
            'Summarize this post',
            'Explain the context behind this post',
            'Assess the claims and risks',
        ]);
        expect(getAskChatPresets('token')[0]).toBe('What is this token?');
    });
});

describe('getAskChatHeading', () => {
    test.each([
        ['post', 'Ask about this post'],
        ['profile', 'Ask about this profile'],
        ['channel', 'Ask about this channel'],
        ['token', 'Ask about this token'],
        ['wallet', 'Ask about this wallet'],
        ['predictionEvent', 'Ask about this market'],
        ['predictionTrader', 'Ask about this trader'],
        ['article', 'Ask about this article'],
        ['perps', 'Ask about this market'],
        ['ownProfile', 'Ask about your portfolio'],
    ] as const)('names %s', (kind, heading) => {
        expect(getAskChatHeading(kind)).toBe(heading);
    });

    test('names the entity itself when it has a short name', () => {
        expect(getAskChatHeading('perps', 'BTC')).toBe('Ask about BTC');
    });
});
