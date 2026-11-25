import { describe, expect, test } from 'vitest';

import { buildChatPageContextMessage, toChatPagePromptIndex } from '#/helpers/buildChatPageContextMessage.js';

describe('buildChatPageContextMessage', () => {
    test('sends no context for a page without an entity', () => {
        expect(buildChatPageContextMessage(null)).toEqual({
            source: 'firefly-web',
            type: 'page-context',
            context: null,
        });
    });

    test('carries the card, the prompts and a heading naming the entity', () => {
        const tool = { name: '@firefly/token-card', payload: { coingecko_id: 'ethereum', symbol: 'ETH' } };

        expect(buildChatPageContextMessage({ kind: 'token', getTool: () => tool })).toEqual({
            source: 'firefly-web',
            type: 'page-context',
            context: {
                kind: 'token',
                heading: 'Ask about ETH',
                tool,
                prompts: ['What is this token?', 'What is driving its price lately?', 'What are the risks?'],
            },
        });
    });

    test.each([
        [
            'post',
            {
                name: '@firefly/social-post',
                payload: { id: '1', author: { displayName: 'Alice' }, text: 'x'.repeat(200) },
            },
            'Ask about this post',
        ],
        ['article', { name: '@firefly/article-card', payload: { id: '123' } }, 'Ask about this article'],
        [
            'predictionEvent',
            { name: '@firefly/prediction-event', payload: { platform: 'polymarket', id: 'some-slug' } },
            'Ask about this market',
        ],
    ] as const)('keeps the generic heading for a %s card without a short name', (kind, tool, heading) => {
        expect(buildChatPageContextMessage({ kind, getTool: () => tool }).context?.heading).toBe(heading);
    });

    test("sends the questions without a card for the user's own profile", () => {
        expect(buildChatPageContextMessage({ kind: 'ownProfile' }).context).toEqual({
            kind: 'ownProfile',
            heading: 'Ask about your portfolio',
            prompts: ['Analyze my portfolio', 'What changed in my assets this week?', 'Review my recent trades'],
        });
    });

    test.each([
        [{ id: '1', author: { displayName: 'Al' }, text: 'gm' }],
        [{ id: '1', author: { displayName: 'Vitalik' } }],
    ])('never names a post by its author or text', (payload) => {
        const tool = { name: '@firefly/social-post', payload };
        expect(buildChatPageContextMessage({ kind: 'post', getTool: () => tool }).context?.heading).toBe(
            'Ask about this post',
        );
    });

    test('names a builder-deployed perps market by its coin', () => {
        const tool = { name: '@firefly/perps-card', payload: { coin: 'xyz:TSLA' } };
        expect(buildChatPageContextMessage({ kind: 'perps', getTool: () => tool }).context?.heading).toBe(
            'Ask about TSLA',
        );
    });

    test('keeps the generic heading for a wallet, whose address is too long to name it', () => {
        const tool = { name: '@firefly/wallet-card', payload: { address: `0x${'1'.repeat(40)}` } };
        expect(buildChatPageContextMessage({ kind: 'wallet', getTool: () => tool }).context?.heading).toBe(
            'Ask about this wallet',
        );
    });

    test('sends no context when the card cannot be built', () => {
        const message = buildChatPageContextMessage({
            kind: 'post',
            getTool: () => {
                throw new Error('no post');
            },
        });

        expect(message.context).toBeNull();
    });
});

describe('toChatPagePromptIndex', () => {
    test.each([0, 2])('keeps %s', (index) => {
        expect(toChatPagePromptIndex(index)).toBe(index);
    });

    test.each([-1, 1.5, Number.NaN, '1', null, undefined])('drops %s', (index) => {
        expect(toChatPagePromptIndex(index)).toBeNull();
    });
});
