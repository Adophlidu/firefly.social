import { describe, expect, it } from 'vitest';

import {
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

    it('leaves invalid comments in the markdown segment', () => {
        const bad = comment('@firefly/unknown', '{}');
        const source = `Hello.\n\n${bad}\n\nBye.`;
        expect(splitMarkdownWithClientTools(source)).toEqual([{ type: 'markdown', text: source }]);
    });

    it(`caps at ${MAX_CLIENT_TOOLS_PER_TURN} widgets per turn`, () => {
        const extra = comment('@firefly/price-chart', '{"ticker":"SOL","id":"solana"}');
        const source = Array.from({ length: 5 }, () => PRICE_CHART).join('\n\n') + `\n\n${extra}`;
        const segments = splitMarkdownWithClientTools(source);
        expect(segments.filter((segment) => segment.type === 'client-tool')).toHaveLength(MAX_CLIENT_TOOLS_PER_TURN);
        const tail = segments.at(-1);
        expect(tail).toMatchObject({ type: 'markdown' });
        if (tail?.type === 'markdown') {
            expect(tail.text).toContain('@firefly/price-chart');
        }
    });

    it('does not extract an unclosed comment', () => {
        const source = 'Lead.\n\n<!-- firefly-ui\n```@firefly/price-chart\n{"ticker":"ETH","id":"ethereum"}\n```\n';
        expect(splitMarkdownWithClientTools(source)).toEqual([{ type: 'markdown', text: source }]);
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
