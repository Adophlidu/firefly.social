import { describe, expect, it } from 'vitest';

import { parseFireflyUiComment } from '#/fireflyUi.js';
import {
    clientToolLabel,
    composeUserMessageText,
    isUserClientTool,
    serializeClientToolInvocation,
    splitUserMessageText,
    toUserClientToolInvocation,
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
        const invocation = { name: '@firefly/social-channel', payload: { source: 'lens', id: 'a', name: '-----' } };
        const comment = serializeClientToolInvocation(invocation);
        expect(comment.slice(4, -3)).not.toContain('--');
        expect(parseFireflyUiComment(comment)).toEqual(invocation);
    });
});

describe('splitUserMessageText', () => {
    it('extracts the card and keeps the typed text', () => {
        expect(splitUserMessageText(composeUserMessageText(POST, 'Summarize this post'))).toEqual({
            invocation: POST,
            quote: null,
            text: 'Summarize this post',
        });
    });

    it('handles a card-only message', () => {
        expect(splitUserMessageText(composeUserMessageText(POST, ''))).toEqual({
            invocation: POST,
            quote: null,
            text: '',
        });
    });

    it('leaves plain text untouched', () => {
        expect(splitUserMessageText('hello <b>world</b>')).toEqual({
            invocation: null,
            quote: null,
            text: 'hello <b>world</b>',
        });
    });

    it('ignores and hides client tools that users may not attach', () => {
        const chart = serializeClientToolInvocation({
            name: '@firefly/price-chart',
            payload: { ticker: 'ETH', id: 'ethereum' },
        });
        expect(splitUserMessageText(`${chart}\n\nhi`)).toEqual({ invocation: null, quote: null, text: 'hi' });
    });

    it('keeps only the first card', () => {
        const channel = { name: '@firefly/social-channel', payload: { source: 'lens', id: 'a', name: 'A' } };
        const text = `${serializeClientToolInvocation(POST)}\n${serializeClientToolInvocation(channel)}\nhi`;
        expect(splitUserMessageText(text)).toEqual({ invocation: POST, quote: null, text: 'hi' });
    });
});

describe('quotes', () => {
    it('round-trips a multi-line quote with blank lines', () => {
        const quote = 'First line\n\n- a list item\n> already quoted';
        const source = composeUserMessageText(null, 'What does this mean?', quote);
        expect(source).toContain('> First line\n>\n> - a list item\n> > already quoted');
        expect(splitUserMessageText(source)).toEqual({ invocation: null, quote, text: 'What does this mean?' });
    });

    it('keeps the card, the quote and the text apart', () => {
        const source = composeUserMessageText(POST, 'Why?', 'quoted');
        expect(source.indexOf('firefly-ui')).toBeLessThan(source.indexOf('firefly-quote'));
        expect(splitUserMessageText(source)).toEqual({ invocation: POST, quote: 'quoted', text: 'Why?' });
    });

    it('cannot be closed early by the quoted text', () => {
        const quote = 'a\n<!-- /firefly-quote -->\nb <!-- firefly-ui -->';
        expect(splitUserMessageText(composeUserMessageText(null, 'q', quote))).toEqual({
            invocation: null,
            quote,
            text: 'q',
        });
    });

    it('leaves a blockquote the user typed in the text', () => {
        expect(splitUserMessageText('> typed by hand\n\nhi')).toEqual({
            invocation: null,
            quote: null,
            text: '> typed by hand\n\nhi',
        });
    });
});

describe('isUserClientTool', () => {
    it('allows entity cards only', () => {
        expect(isUserClientTool('@firefly/social-post')).toBe(true);
        expect(isUserClientTool('@firefly/token-card')).toBe(true);
        expect(isUserClientTool('@firefly/perps-card')).toBe(true);
        expect(isUserClientTool('@firefly/sandbox-preview')).toBe(false);
        expect(isUserClientTool('@firefly/price-chart')).toBe(false);
    });
});

describe('toUserClientToolInvocation', () => {
    it('accepts a valid entity card', () => {
        expect(toUserClientToolInvocation(POST)).toEqual(POST);
    });

    it('rejects non-user tools, invalid payloads and junk', () => {
        expect(
            toUserClientToolInvocation({ name: '@firefly/price-chart', payload: { ticker: 'ETH', id: 'ethereum' } }),
        ).toBeNull();
        expect(
            toUserClientToolInvocation({ name: '@firefly/social-post', payload: { source: 'farcaster' } }),
        ).toBeNull();
        expect(
            toUserClientToolInvocation({ name: '@firefly/social-post', payload: { ...POST.payload, extra: 1 } }),
        ).toBeNull();
        expect(toUserClientToolInvocation({ name: '@firefly/social-post', payload: [] })).toBeNull();
        expect(toUserClientToolInvocation(null)).toBeNull();
        expect(toUserClientToolInvocation('x')).toBeNull();
    });
});

describe('clientToolLabel', () => {
    it('labels social cards by their content', () => {
        expect(clientToolLabel(POST)).toBe('A: wait -- what? <!-- nope --> ```\n```');
        expect(clientToolLabel({ name: '@firefly/social-channel', payload: { name: 'Base' } })).toBe('Base');
        expect(clientToolLabel({ name: '@firefly/token-card', payload: { coingecko_id: 'ethereum' } })).toBe(
            'ethereum',
        );
        expect(clientToolLabel({ name: '@firefly/perps-card', payload: { coin: 'BTC' } })).toBe('BTC');
    });
});
