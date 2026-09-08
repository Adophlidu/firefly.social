// #10320 Phase-0 spike: one schema + one renderer over a plaintext post and a
// full-GFM Snapshot body; the article "keep-list" as a render-time `allow` filter.

import { ALL_ENTITIES, detectEntities, parseMarkdown, parsePlaintext } from '@dimensiondev/markup';
import { Source } from '@dimensiondev/enums';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { MarkupRenderer, type MarkupRendererProps } from '#/MarkupRenderer.js';
import { type MarkupServices, MarkupServicesProvider } from '#/markupServices.js';

const html = (props: MarkupRendererProps) => renderToStaticMarkup(createElement(MarkupRenderer, props));

const htmlWith = (services: Partial<MarkupServices>, props: MarkupRendererProps) =>
    renderToStaticMarkup(
        createElement(
            MarkupServicesProvider,
            {
                value: {
                    LinkComponent: ({ href, children }) => createElement('a', { href, 'data-svc': '1' }, children),
                    ...services,
                } as MarkupServices,
            },
            createElement(MarkupRenderer, props),
        ),
    );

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

describe('MarkupRenderer — MarkupServices injection', () => {
    const post = detectEntities(parsePlaintext('gm @dwr.eth see t.co/x9'), {
        source: Source.Farcaster,
        knownMentions: [{ handle: 'dwr.eth', profileId: '3', source: Source.Farcaster }],
        enabled: ALL_ENTITIES,
    });

    it('uses an injected renderMention instead of the plain-text fallback', () => {
        const out = htmlWith(
            { renderMention: (m) => createElement('span', { 'data-mention': m.profileId }, `@${m.handle}`) },
            { document: post },
        );
        expect(out).toContain('data-mention="3"');
    });

    it('routes every link through the injected LinkComponent', () => {
        const out = htmlWith({}, { document: post });
        expect(out).toMatch(/<a[^>]+data-svc="1"[^>]*>t\.co\/x9<\/a>/);
    });

    it('rewrites a url href through resolveUrl', () => {
        const out = htmlWith(
            { resolveUrl: (u) => (u.raw.startsWith('t.co/') ? 'https://real.example/full' : u.href) },
            { document: post },
        );
        expect(out).toContain('href="https://real.example/full"');
    });

    it('lets renderUrl fully replace a url token (async t.co component)', () => {
        const out = htmlWith(
            { renderUrl: (u) => createElement('span', { 'data-tco': u.raw }, 'resolving…') },
            { document: post },
        );
        expect(out).toContain('data-tco="t.co/x9"');
        expect(out).toContain('resolving…');
        // renderUrl wins over the default LinkComponent path
        expect(out).not.toMatch(/<a[^>]+>t\.co\/x9<\/a>/);
    });

    it('rewrites an image src through resolveImageSrc, and drops it when that returns undefined', () => {
        const doc = parseMarkdown('![a](ipfs://QmX)\n\n![b](ipfs://QmDrop)');
        const rewritten = htmlWith(
            { resolveImageSrc: (src) => src.replace('ipfs://', 'https://gw.example/') },
            { document: doc },
        );
        expect(rewritten).toContain('src="https://gw.example/QmX"');

        const dropped = htmlWith(
            { resolveImageSrc: (src) => (src.includes('QmDrop') ? undefined : src) },
            { document: doc },
        );
        expect(dropped).toContain('src="ipfs://QmX"');
        expect(dropped).not.toContain('QmDrop');
    });

    it('falls back to plain styled text when no entity renderer is provided', () => {
        const out = html({ document: post });
        expect(out).toContain('<span class="text-highlight">@dwr.eth</span>');
    });
});

describe('MarkupRenderer — inline + block variants', () => {
    it('renders strikethrough as <del> and an inline image as <img>', () => {
        const out = html({ document: parseMarkdown('~~old~~ text ![a](https://img.example/z.png) end') });
        expect(out).toContain('<del>old</del>');
        expect(out).toMatch(/<img[^>]+src="https:\/\/img\.example\/z\.png"/);
    });

    it('nests an <ol>/<ul> inside its parent <li>', () => {
        const out = html({ document: parseMarkdown('- top\n    1. nested one\n    2. nested two') });
        expect(out).toMatch(/<li>[^]*<ol[^]*<\/ol>[^]*<\/li>/);
    });

    it('renders an empty document to an empty container', () => {
        expect(html({ document: { blocks: [] } })).toBe('<div></div>');
    });

    it('applies the className prop to the container', () => {
        expect(html({ document: { blocks: [] }, className: 'markup' })).toBe('<div class="markup"></div>');
    });
});

describe('MarkupRenderer — plain mode', () => {
    it('unwraps strong / emphasis / strikethrough / inline code, keeps links and entities', () => {
        const doc = detectEntities(
            parseMarkdown('**bold** *italic* ~~gone~~ `code`, see https://e.example and [x](https://l.example)'),
            { enabled: ALL_ENTITIES },
        );
        const out = html({ document: doc, plain: true });
        expect(out).not.toMatch(/<(strong|em|del|code)>/);
        expect(out).toContain('bold');
        expect(out).toContain('italic');
        expect(out).toContain('code');
        // links + url entities survive
        expect(out).toContain('<a href="https://l.example"');
        expect(out).toContain('https://e.example');
    });

    it('keeps paragraph structure and breaks', () => {
        const doc = parsePlaintext('line one\nline two\n\npara two');
        const out = html({ document: doc, plain: true, allow: ['paragraph'] });
        expect(out).toContain('<br/>');
        expect((out.match(/<p>/g) ?? []).length).toBe(2);
    });
});

describe('MarkupRenderer — golden markup', () => {
    it('full-GFM document → stable HTML', () => {
        const doc = detectEntities(
            parseMarkdown('## Plan\n\n- do **a** with [x](https://e.example)\n- see #tag\n\n> note'),
            {
                enabled: ALL_ENTITIES,
            },
        );
        expect(html({ document: doc, className: 'markup' })).toMatchInlineSnapshot(
            `"<div class="markup"><h2>Plan</h2><ul><li><p>do <strong>a</strong> with <a href="https://e.example" target="_blank" rel="noreferrer noopener">x</a></p></li><li><p>see <span class="text-highlight">#tag</span></p></li></ul><blockquote><p>note</p></blockquote></div>"`,
        );
    });

    it('plaintext post → stable HTML with entity chips', () => {
        const doc = detectEntities(parsePlaintext('gm @dwr.eth\n$OP to /founders'), {
            source: Source.Farcaster,
            knownMentions: [{ handle: 'dwr.eth', profileId: '3', source: Source.Farcaster }],
            enabled: ALL_ENTITIES,
        });
        expect(html({ document: doc })).toMatchInlineSnapshot(
            `"<div><p>gm <span class="text-highlight">@dwr.eth</span><br/><span class="text-highlight">$OP</span> to <span class="text-highlight">/founders</span></p></div>"`,
        );
    });
});

describe('MarkupRenderer — onImageActivate', () => {
    const doc = parseMarkdown('![one](https://img.example/1.png)\n\ntext ![two](https://img.example/2.png) more');

    it('marks images interactive only when a handler is provided', () => {
        expect(html({ document: doc })).not.toContain('cursor-pointer');
        expect(htmlWith({ onImageActivate: () => {} }, { document: doc })).toContain('class="cursor-pointer"');
    });

    it('resolveImageSrc feeds the collected image list', () => {
        const out = htmlWith(
            { onImageActivate: () => {}, resolveImageSrc: (src) => src.replace('https://img.example', 'https://cdn') },
            { document: doc },
        );
        expect(out).toContain('src="https://cdn/1.png"');
        expect(out).toContain('src="https://cdn/2.png"');
    });
});
