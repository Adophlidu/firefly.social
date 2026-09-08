/// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { Markup } from '#/components/Markup/Markup.js';
import type { Post } from '#/providers/types/SocialMedia.js';

// Stub the firefly services so the provider / next-auth import graph stays out of
// the test. Each entity renderer emits an identifiable marker; the `#SYSTOGGLEMORE`
// sentinel branch mirrors the real implementation.
vi.mock('#/components/Markup/fireflyMarkupServices.js', () => ({
    makeFireflyMarkupServices: () => ({
        LinkComponent: ({ href, children }: { href: string; children: unknown }) =>
            createElement('a', { href }, children as never),
        renderMention: (m: { raw: string }) => createElement('span', { 'data-entity': 'mention' }, m.raw),
        renderHashtag: (h: { raw: string }) =>
            h.raw === '#SYSTOGGLEMORE'
                ? createElement('span', { 'data-toggle-more': '' }, 'Show more')
                : createElement('span', { 'data-entity': 'hashtag' }, h.raw),
        renderCashtag: (c: { raw: string }) => createElement('span', { 'data-entity': 'cashtag' }, c.raw),
        renderChannel: (c: { raw: string }) => createElement('span', { 'data-entity': 'channel' }, c.raw),
        renderAddress: (a: { raw: string }) => createElement('span', { 'data-entity': 'address' }, a.raw),
        renderUrl: (u: { raw: string }) => createElement('span', { 'data-entity': 'url' }, u.raw),
    }),
    postMentionFacets: () => undefined,
}));

afterEach(cleanup);

const POST = { source: Source.Farcaster } as Post;
const EVM = '0x1111111111111111111111111111111111111111';

describe('Markup — post body', () => {
    test('detects the full entity set', () => {
        const { container } = render(
            createElement(
                Markup,
                { post: POST },
                `gm @alice $DEGEN #onchain read https://example.com tip ${EVM}`,
            ),
        );
        const kinds = [...container.querySelectorAll('[data-entity]')].map((el) => el.getAttribute('data-entity'));
        expect(kinds).toEqual(expect.arrayContaining(['mention', 'cashtag', 'hashtag', 'url', 'address']));
    });

    test('keeps markdown block structure — heading, list, fenced code', () => {
        const { container } = render(
            createElement(Markup, { post: POST }, '# Title\n\n- one\n- two\n\n```\ncode()\n```'),
        );
        expect(container.querySelector('h1')?.textContent).toBe('Title');
        expect(container.querySelectorAll('li')).toHaveLength(2);
        expect(container.querySelector('pre code')?.textContent).toContain('code()');
    });

    test('disables italic but keeps bold', () => {
        const { container } = render(createElement(Markup, { post: POST }, 'a *soft* and **hard** stop'));
        expect(container.querySelector('em')).toBeNull();
        expect(container.textContent).toContain('_soft_');
        expect(container.querySelector('strong')?.textContent).toBe('hard');
    });

    test('renders the #SYSTOGGLEMORE sentinel as the show-more toggle', () => {
        const { container } = render(createElement(Markup, { post: POST }, 'truncated body… #SYSTOGGLEMORE'));
        expect(container.querySelector('[data-toggle-more]')).not.toBeNull();
        expect(container.textContent).not.toContain('#SYSTOGGLEMORE');
    });

    test('renders nothing for empty content', () => {
        const { container } = render(createElement(Markup, { post: POST, children: '   ' }));
        expect(container.innerHTML).toBe('');
    });
});
