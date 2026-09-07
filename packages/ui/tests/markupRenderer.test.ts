// #10320 Phase-0 spike: one schema + one renderer over a plaintext post and a
// full-GFM Snapshot body; the article "keep-list" as a render-time `allow` filter.

import { ALL_ENTITIES, detectEntities, parseMarkdown, parsePlaintext } from '@dimensiondev/markup';
import { Source } from '@dimensiondev/enums';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { MarkupRenderer, type MarkupRendererProps } from '#/MarkupRenderer.js';

const html = (props: MarkupRendererProps) => renderToStaticMarkup(createElement(MarkupRenderer, props));

const SNAPSHOT_BODY = `# FIP-42

## Summary

Allocates **3M OP**. See https://gov.optimism.io and the #grants tag.

| Track | Amount |
| :-- | --: |
| Builders | 1.4M |

1. Ratify
2. Apply

> Quorum 30%.

\`\`\`solidity
function execute() external {}
\`\`\`
`;

const POST = 'gm @dwr.eth\n$OP up, see /founders #onchain';

describe('MarkupRenderer — full-GFM Snapshot document', () => {
    const out = html({ document: detectEntities(parseMarkdown(SNAPSHOT_BODY), { enabled: ALL_ENTITIES }) });

    it('renders every GFM block type', () => {
        expect(out).toContain('<h1>FIP-42</h1>');
        expect(out).toContain('<h2>Summary</h2>');
        expect(out).toContain('<table>');
        expect(out).toMatch(/<th[^>]*>Track<\/th>/);
        expect(out).toContain('<ol');
        expect(out).toContain('<blockquote>');
        expect(out).toContain('function execute()');
        expect(out).toContain('<strong>3M OP</strong>');
    });

    it('renders the autolinked URL and #grants via defaultMarkupServices', () => {
        expect(out).toMatch(/<a[^>]+href="https:\/\/gov\.optimism\.io"/);
        expect(out).toContain('#grants');
    });
});

describe('MarkupRenderer — article keep-list via `allow`', () => {
    it('drops table and code blocks', () => {
        const out = html({
            document: parseMarkdown(SNAPSHOT_BODY),
            allow: ['paragraph', 'heading', 'list', 'listItem', 'blockquote', 'image'],
        });
        expect(out).not.toContain('<table>');
        expect(out).not.toContain('<pre>');
        expect(out).toContain('<h2>Summary</h2>');
    });
});

describe('MarkupRenderer — plaintext post (same renderer)', () => {
    const out = html({
        document: detectEntities(parsePlaintext(POST), {
            source: Source.Farcaster,
            knownMentions: [{ handle: 'dwr.eth', profileId: '3', source: Source.Farcaster }],
            enabled: ALL_ENTITIES,
        }),
    });

    it('has no markdown structure, keeps the hard break', () => {
        expect(out).not.toMatch(/<(h1|ul|ol|em)\b/);
        expect(out).toContain('<br');
    });

    it('shows the entity chips', () => {
        for (const chip of ['@dwr.eth', '$OP', '/founders', '#onchain']) expect(out).toContain(chip);
    });
});
