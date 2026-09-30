import { describe, expect, it } from 'vitest';

import { parseFireflyUiComment } from '#/fireflyUi.js';
import {
    composeUserMessageText,
    isUserClientTool,
    serializeClientToolInvocation,
    splitUserMessageText,
} from '#/userClientTools.js';

const POST = {
    name: '@firefly/social-post',
    payload: {
        source: 'farcaster',
        id: '0xabc',
        author: { displayName: 'A', handle: 'a' },
        text: 'wait -- what? <!-- nope --> ```\n```',
    },
};

describe('serializeClientToolInvocation', () => {
    it('round-trips through the firefly-ui parser, even with -- and --> in text', () => {
        const comment = serializeClientToolInvocation(POST);
        expect(comment.slice(4, -3)).not.toContain('--');
        expect(parseFireflyUiComment(comment)).toEqual(POST);
    });

    it('escapes runs of dashes', () => {
        const invocation = { name: '@firefly/channel-card', payload: { source: 'lens', id: 'a', name: '-----' } };
        const comment = serializeClientToolInvocation(invocation);
        expect(comment.slice(4, -3)).not.toContain('--');
        expect(parseFireflyUiComment(comment)).toEqual(invocation);
    });
});

describe('splitUserMessageText', () => {
    it('extracts the card and keeps the typed text', () => {
        expect(splitUserMessageText(composeUserMessageText(POST, 'Summarize this post'))).toEqual({
            invocation: POST,
            text: 'Summarize this post',
        });
    });

    it('handles a card-only message', () => {
        expect(splitUserMessageText(composeUserMessageText(POST, ''))).toEqual({ invocation: POST, text: '' });
    });

    it('leaves plain text untouched', () => {
        expect(splitUserMessageText('hello <b>world</b>')).toEqual({ invocation: null, text: 'hello <b>world</b>' });
    });

    it('ignores and hides client tools that users may not attach', () => {
        const chart = serializeClientToolInvocation({
            name: '@firefly/price-chart',
            payload: { ticker: 'ETH', id: 'ethereum' },
        });
        expect(splitUserMessageText(`${chart}\n\nhi`)).toEqual({ invocation: null, text: 'hi' });
    });

    it('keeps only the first card', () => {
        const channel = { name: '@firefly/channel-card', payload: { source: 'lens', id: 'a', name: 'A' } };
        const text = `${serializeClientToolInvocation(POST)}\n${serializeClientToolInvocation(channel)}\nhi`;
        expect(splitUserMessageText(text)).toEqual({ invocation: POST, text: 'hi' });
    });
});

describe('isUserClientTool', () => {
    it('allows entity cards only', () => {
        expect(isUserClientTool('@firefly/social-post')).toBe(true);
        expect(isUserClientTool('@firefly/token-card')).toBe(true);
        expect(isUserClientTool('@firefly/sandbox-preview')).toBe(false);
        expect(isUserClientTool('@firefly/price-chart')).toBe(false);
    });
});
