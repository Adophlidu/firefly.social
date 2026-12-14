import { describe, expect, it } from 'vitest';

import {
    isolateFireflyUiComments,
    markdownHasClientTool,
    MAX_CLIENT_TOOLS_PER_TURN,
    parseFireflyUiComment,
    partsHaveClientTool,
    splitMarkdownWithClientTools,
    stripFireflyUiComments,
} from '#/fireflyUi.js';

function comment(name: string, json: string): string {
    return `<!-- firefly-ui\n\`\`\`${name}\n${json}\n\`\`\`\n-->`;
}

const PRICE_CHART = comment('@firefly/price-chart', '{"ticker":"ETH","id":"ethereum","range":"7d","ref":"quote-1"}');
const SANDBOX_PREVIEW = comment(
    '@firefly/sandbox-preview',
    '{"url":"https://example.vercel.run/index.html","kind":"html","ref":"sandbox-1"}',
);

describe('parseFireflyUiComment', () => {
    it('parses a price-chart payload', () => {
        expect(parseFireflyUiComment(PRICE_CHART)).toEqual({
            name: '@firefly/price-chart',
            payload: { ticker: 'ETH', id: 'ethereum', range: '7d', ref: 'quote-1' },
        });
    });

    it('parses a sandbox-preview payload', () => {
        expect(parseFireflyUiComment(SANDBOX_PREVIEW)).toEqual({
            name: '@firefly/sandbox-preview',
            payload: { url: 'https://example.vercel.run/index.html', kind: 'html', ref: 'sandbox-1' },
        });
    });

    it('accepts the inner comment body without delimiters', () => {
        expect(
            parseFireflyUiComment('firefly-ui\n```@firefly/price-chart\n{"ticker":"BTC","id":"bitcoin"}\n```'),
        ).toEqual({
            name: '@firefly/price-chart',
            payload: { ticker: 'BTC', id: 'bitcoin' },
        });
    });

    it('rejects an unknown tool name', () => {
        expect(parseFireflyUiComment(comment('@firefly/chart', '{"ticker":"ETH","id":"ethereum"}'))).toBeNull();
    });

    it('rejects invalid JSON', () => {
        expect(parseFireflyUiComment(comment('@firefly/price-chart', '{'))).toBeNull();
    });

    it('rejects extra keys', () => {
        expect(
            parseFireflyUiComment(comment('@firefly/price-chart', '{"ticker":"ETH","id":"ethereum","series":[]}')),
        ).toBeNull();
    });

    it('rejects a payload missing required fields', () => {
        expect(parseFireflyUiComment(comment('@firefly/price-chart', '{"ticker":"ETH"}'))).toBeNull();
        expect(parseFireflyUiComment(comment('@firefly/sandbox-preview', '{"kind":"html"}'))).toBeNull();
    });

    it('rejects a JSON array', () => {
        expect(parseFireflyUiComment(comment('@firefly/price-chart', '[]'))).toBeNull();
    });

    it('parses a token-card payload (CEX and DEX paths)', () => {
        expect(parseFireflyUiComment(comment('@firefly/token-card', '{"coingecko_id":"ethereum"}'))).toEqual({
            name: '@firefly/token-card',
            payload: { coingecko_id: 'ethereum' },
        });
        expect(
            parseFireflyUiComment(
                comment(
                    '@firefly/token-card',
                    '{"chain_id":8453,"address":"0x4200000000000000000000000000000000000006"}',
                ),
            ),
        ).toEqual({
            name: '@firefly/token-card',
            payload: { chain_id: 8453, address: '0x4200000000000000000000000000000000000006' },
        });
    });

    it('rejects a token-card payload with an unknown key', () => {
        expect(
            parseFireflyUiComment(comment('@firefly/token-card', '{"coingecko_id":"ethereum","price":1}')),
        ).toBeNull();
    });

    it('parses a perps-card payload', () => {
        expect(parseFireflyUiComment(comment('@firefly/perps-card', '{"coin":"xyz:TSLA"}'))).toEqual({
            name: '@firefly/perps-card',
            payload: { coin: 'xyz:TSLA' },
        });
        expect(parseFireflyUiComment(comment('@firefly/perps-card', '{"coin":"BTC","price":1}'))).toBeNull();
    });

    it('parses a prediction-event payload', () => {
        expect(
            parseFireflyUiComment(
                comment('@firefly/prediction-event', '{"platform":"polymarket","id":"will-it-rain","multi":true}'),
            ),
        ).toEqual({
            name: '@firefly/prediction-event',
            payload: { platform: 'polymarket', id: 'will-it-rain', multi: true },
        });
    });

    it('rejects a prediction-event payload with an unknown key or missing id', () => {
        expect(
            parseFireflyUiComment(comment('@firefly/prediction-event', '{"platform":"unknown","id":"1","x":1}')),
        ).toBeNull();
        expect(parseFireflyUiComment(comment('@firefly/prediction-event', '{"platform":"unknown"}'))).toBeNull();
    });

    it('parses a prediction-trader payload', () => {
        const address = '0x1234abcd1234abcd1234abcd1234abcd1234abcd';
        expect(
            parseFireflyUiComment(
                comment('@firefly/prediction-trader', `{"platform":"polymarket","address":"${address}"}`),
            ),
        ).toEqual({
            name: '@firefly/prediction-trader',
            payload: { platform: 'polymarket', address },
        });
    });

    it('rejects a prediction-trader payload with an unknown key or missing address', () => {
        expect(
            parseFireflyUiComment(
                comment('@firefly/prediction-trader', '{"platform":"unknown","address":"0x0","x":1}'),
            ),
        ).toBeNull();
        expect(parseFireflyUiComment(comment('@firefly/prediction-trader', '{"platform":"unknown"}'))).toBeNull();
    });

    it('parses an article-card payload', () => {
        expect(parseFireflyUiComment(comment('@firefly/article-card', '{"id":"AbC123","ref":"a-1"}'))).toEqual({
            name: '@firefly/article-card',
            payload: { id: 'AbC123', ref: 'a-1' },
        });
    });

    it('rejects an article-card payload with an unknown key or missing id', () => {
        expect(parseFireflyUiComment(comment('@firefly/article-card', '{"id":"a","body":"x"}'))).toBeNull();
        expect(parseFireflyUiComment(comment('@firefly/article-card', '{}'))).toBeNull();
    });

    it('parses social-post / social-profile / social-channel payloads', () => {
        const post = '{"source":"lens","id":"slug","author":{"displayName":"A","handle":"a"},"text":"hi"}';
        expect(parseFireflyUiComment(comment('@firefly/social-post', post))?.name).toBe('@firefly/social-post');
        expect(
            parseFireflyUiComment(
                comment('@firefly/social-profile', '{"source":"bsky","handle":"a.bsky.social","displayName":"A"}'),
            )?.name,
        ).toBe('@firefly/social-profile');
        expect(
            parseFireflyUiComment(
                comment('@firefly/social-channel', '{"source":"farcaster","id":"base","name":"Base"}'),
            )?.name,
        ).toBe('@firefly/social-channel');
    });

    it('rejects social entity payloads with unknown keys or missing fields', () => {
        expect(
            parseFireflyUiComment(comment('@firefly/social-post', '{"source":"lens","id":"a","author":{},"url":"x"}')),
        ).toBeNull();
        expect(parseFireflyUiComment(comment('@firefly/social-profile', '{"source":"lens","handle":"a"}'))).toBeNull();
        expect(parseFireflyUiComment(comment('@firefly/social-channel', '{"source":"lens","name":"A"}'))).toBeNull();
    });

    it('parses a wallet-card payload', () => {
        const address = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';
        expect(parseFireflyUiComment(comment('@firefly/wallet-card', `{"address":"${address}"}`))).toEqual({
            name: '@firefly/wallet-card',
            payload: { address },
        });
    });

    it('parses a transaction-card payload', () => {
        const hash = '0x5eee8b6e11e9aca63f45c3703a8294b5993930d65f47aaa9669777c28d969f1b';
        expect(parseFireflyUiComment(comment('@firefly/transaction-card', `{"chain_id":1,"hash":"${hash}"}`))).toEqual({
            name: '@firefly/transaction-card',
            payload: { chain_id: 1, hash },
        });
    });

    it('rejects wallet-card / transaction-card payloads with an unknown key or missing required field', () => {
        expect(parseFireflyUiComment(comment('@firefly/wallet-card', '{"address":"0x0","x":1}'))).toBeNull();
        expect(parseFireflyUiComment(comment('@firefly/wallet-card', '{}'))).toBeNull();
        expect(parseFireflyUiComment(comment('@firefly/transaction-card', '{"chain_id":1}'))).toBeNull();
    });
});

describe('splitMarkdownWithClientTools', () => {
    it('keeps prose and mounts widgets in place of comments', () => {
        const source = `ETH is about $3,421.\n\n${PRICE_CHART}\n\nThe move is mostly ETF flow.\n\n${SANDBOX_PREVIEW}\n`;
        expect(splitMarkdownWithClientTools(source)).toEqual([
            { type: 'markdown', text: 'ETH is about $3,421.\n\n' },
            {
                type: 'client-tool',
                name: '@firefly/price-chart',
                payload: { ticker: 'ETH', id: 'ethereum', range: '7d', ref: 'quote-1' },
            },
            { type: 'markdown', text: '\n\nThe move is mostly ETF flow.\n\n' },
            {
                type: 'client-tool',
                name: '@firefly/sandbox-preview',
                payload: { url: 'https://example.vercel.run/index.html', kind: 'html', ref: 'sandbox-1' },
            },
            { type: 'markdown', text: '\n' },
        ]);
    });

    it('omits invalid firefly-ui comments from markdown', () => {
        const bad = comment('@firefly/unknown', '{}');
        const source = `Hello.\n\n${bad}\n\nBye.`;
        expect(splitMarkdownWithClientTools(source)).toEqual([
            { type: 'markdown', text: 'Hello.\n\n' },
            { type: 'markdown', text: '\n\nBye.' },
        ]);
    });

    it(`caps at ${MAX_CLIENT_TOOLS_PER_TURN} widgets per turn`, () => {
        const extra = comment('@firefly/price-chart', '{"ticker":"SOL","id":"solana"}');
        const source = Array.from({ length: 5 }, () => PRICE_CHART).join('\n\n') + `\n\n${extra}`;
        const segments = splitMarkdownWithClientTools(source);
        expect(segments.filter((segment) => segment.type === 'client-tool')).toHaveLength(MAX_CLIENT_TOOLS_PER_TURN);
        const markdown = segments
            .filter((segment) => segment.type === 'markdown')
            .map((segment) => (segment.type === 'markdown' ? segment.text : ''))
            .join('');
        expect(markdown).not.toContain('firefly-ui');
        expect(markdown).not.toContain('@firefly/price-chart');
    });

    it('never surfaces firefly-ui markup while the comment is still streaming in', () => {
        const source = `ETH is about $3,421.\n\n${PRICE_CHART}\n\nThe move is mostly ETF flow.`;
        let sawCard = false;
        for (let index = 0; index <= source.length; index += 1) {
            const segments = splitMarkdownWithClientTools(source.slice(0, index));
            const markdown = segments
                .filter((segment) => segment.type === 'markdown')
                .map((segment) => (segment.type === 'markdown' ? segment.text : ''))
                .join('');
            expect(markdown).not.toContain('<!--');
            expect(markdown).not.toContain('firefly-ui');
            if (segments.some((segment) => segment.type === 'client-tool')) sawCard = true;
        }
        expect(sawCard).toBe(true);
    });

    it('omits an unclosed firefly-ui comment so streaming does not flash the markup', () => {
        const source = 'Lead.\n\n<!-- firefly-ui\n```@firefly/price-chart\n{"ticker":"ETH","id":"ethereum"}\n```\n';
        expect(splitMarkdownWithClientTools(source)).toEqual([{ type: 'markdown', text: 'Lead.\n\n' }]);
    });

    it('omits a trailing comment opener that may become firefly-ui', () => {
        expect(splitMarkdownWithClientTools('Lead.\n\n<!--')).toEqual([{ type: 'markdown', text: 'Lead.\n\n' }]);
        expect(splitMarkdownWithClientTools('Lead.\n\n<!-- fi')).toEqual([{ type: 'markdown', text: 'Lead.\n\n' }]);
        expect(splitMarkdownWithClientTools('<!-- firefly-ui')).toEqual([{ type: 'markdown', text: '' }]);
    });

    it('keeps an unclosed comment that cannot become firefly-ui', () => {
        const source = 'Lead.\n\n<!-- TODO';
        expect(splitMarkdownWithClientTools(source)).toEqual([{ type: 'markdown', text: source }]);
    });

    it('splits post drafts, one card per version', () => {
        const first = { text: 'gm\n\nshipping today 🚀', platform: 'twitter', title: 'Version 1' };
        const second = { text: 'gm, shipping today', title: 'Version 2 · shorter' };
        const source = [
            'Here are two takes.',
            comment('@firefly/post-draft', JSON.stringify(first)),
            comment('@firefly/post-draft', JSON.stringify(second)),
            'Press "Edit & publish" to post one.',
        ].join('\n\n');

        expect(splitMarkdownWithClientTools(source)).toEqual([
            { type: 'markdown', text: 'Here are two takes.\n\n' },
            { type: 'client-tool', name: '@firefly/post-draft', payload: first },
            { type: 'markdown', text: '\n\n' },
            { type: 'client-tool', name: '@firefly/post-draft', payload: second },
            { type: 'markdown', text: '\n\nPress "Edit & publish" to post one.' },
        ]);
    });

    it('drops a post draft without text or with extra keys', () => {
        expect(
            splitMarkdownWithClientTools(`Lead.\n\n${comment('@firefly/post-draft', '{"platform":"lens"}')}`),
        ).toEqual([{ type: 'markdown', text: 'Lead.\n\n' }]);
        expect(
            splitMarkdownWithClientTools(`Lead.\n\n${comment('@firefly/post-draft', '{"text":"gm","ref":"a"}')}`),
        ).toEqual([{ type: 'markdown', text: 'Lead.\n\n' }]);
    });
});

describe('isolateFireflyUiComments', () => {
    it('breaks an inline firefly-ui opener onto its own line', () => {
        expect(isolateFireflyUiComments(`ETH is about $3,421.${PRICE_CHART}`)).toBe(
            `ETH is about $3,421.\n${PRICE_CHART}`,
        );
    });

    it('breaks a still-streaming inline opener onto its own line', () => {
        expect(isolateFireflyUiComments('ETH is about $3,421.<!-- fire')).toBe('ETH is about $3,421.\n<!-- fire');
        expect(isolateFireflyUiComments('ETH is about $3,421.<!-- firefly-ui\n```@firefly/price-chart\n{')).toBe(
            'ETH is about $3,421.\n<!-- firefly-ui\n```@firefly/price-chart\n{',
        );
    });

    it('leaves an already line-started comment untouched', () => {
        const source = `ETH is about $3,421.\n${PRICE_CHART}\n\nMore.`;
        expect(isolateFireflyUiComments(source)).toBe(source);
    });

    it('leaves a non-firefly-ui inline comment untouched', () => {
        expect(isolateFireflyUiComments('text <!-- TODO --> more')).toBe('text <!-- TODO --> more');
        expect(isolateFireflyUiComments('text <!-- TODO')).toBe('text <!-- TODO');
    });

    it('is a no-op when there is no comment', () => {
        expect(isolateFireflyUiComments('just prose, no markup')).toBe('just prose, no markup');
    });

    // Character-by-character stream replay; allow headroom under parallel CI load.
    it('keeps every streamed prefix free of firefly-ui markup once markdown-parsed', { timeout: 15_000 }, async () => {
        const { IncrementalMarkdownParser } = await import('#/incrementalMarkdown.js');
        const source = `ETH is about $3,421.${PRICE_CHART}\n\nThe move is mostly ETF flow.\n\nMore context.\n\nStill more.`;
        const parser = new IncrementalMarkdownParser();
        let sawCard = false;
        for (let index = 1; index <= source.length; index += 1) {
            const text = isolateFireflyUiComments(source.slice(0, index));
            const { frozen, tail } = parser.update(text);
            let markdown = '';
            for (const slice of [...frozen, ...tail]) {
                const slug = text.slice(slice.start, slice.end);
                if (!slug) continue;
                for (const segment of splitMarkdownWithClientTools(slug)) {
                    if (segment.type === 'client-tool') sawCard = true;
                    else markdown += segment.text;
                }
            }
            expect(markdown).not.toContain('<!--');
            expect(markdown).not.toContain('firefly-ui');
            expect(markdown).not.toContain('```@firefly/');
        }
        expect(sawCard).toBe(true);
    });
});

describe('stripFireflyUiComments', () => {
    it('removes firefly-ui comments from copy text', () => {
        expect(stripFireflyUiComments(`ETH is about $3,421.\n\n${PRICE_CHART}\n\nThe move is mostly ETF flow.`)).toBe(
            'ETH is about $3,421.\n\nThe move is mostly ETF flow.',
        );
    });
});

describe('markdownHasClientTool', () => {
    it('finds a sandbox-preview comment and ignores other tools', () => {
        const source = `Ready.\n\n${SANDBOX_PREVIEW}\n`;
        expect(markdownHasClientTool(source, '@firefly/sandbox-preview')).toBe(true);
        expect(markdownHasClientTool(source, '@firefly/price-chart')).toBe(false);
        expect(markdownHasClientTool('no widgets', '@firefly/sandbox-preview')).toBe(false);
    });

    it('scans text parts only', () => {
        expect(
            partsHaveClientTool(
                [
                    { type: 'dynamic-tool', text: SANDBOX_PREVIEW },
                    { type: 'text', text: `Lead.\n\n${SANDBOX_PREVIEW}` },
                ],
                '@firefly/sandbox-preview',
            ),
        ).toBe(true);
        expect(partsHaveClientTool([{ type: 'text', text: PRICE_CHART }], '@firefly/sandbox-preview')).toBe(false);
    });
});
