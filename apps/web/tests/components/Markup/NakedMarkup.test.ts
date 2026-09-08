/// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { NakedMarkup } from '#/components/Markup/NakedMarkup.js';
import type { Post } from '#/providers/types/SocialMedia.js';

// The plainLinks path never touches the firefly services; stub them so the
// provider / next-auth import graph stays out of the test.
vi.mock('#/components/Markup/fireflyMarkupServices.js', () => ({
    makeFireflyMarkupServices: () => ({ LinkComponent: ({ children }: { children: unknown }) => children }),
    postMentionFacets: () => undefined,
}));

afterEach(cleanup);

const POST = { source: Source.Farcaster } as Post;

describe('NakedMarkup — plainLinks', () => {
    test('flattens markdown and shows entities as text, no link chips', () => {
        const { container } = render(
            createElement(
                NakedMarkup,
                { post: POST, plainLinks: true },
                'gm **everyone** @alice see https://example.com/very/long/path/here #onchain',
            ),
        );
        expect(container.querySelector('strong')).toBeNull();
        expect(container.querySelector('a')).toBeNull();
        expect(container.textContent).toContain('@alice');
        expect(container.textContent).toContain('#onchain');
        expect(container.textContent).not.toContain('/very/long/path/here');
    });

    test('keeps single newlines as breaks and separate paragraphs', () => {
        const { container } = render(createElement(NakedMarkup, { post: POST, plainLinks: true }, 'one\ntwo\n\nthree'));
        expect(container.querySelectorAll('br')).toHaveLength(1);
        expect(container.querySelectorAll('p')).toHaveLength(2);
    });

    test('renders nothing for empty content', () => {
        const { container } = render(createElement(NakedMarkup, { post: POST, plainLinks: true, children: '' }));
        expect(container.innerHTML).toBe('');
    });
});
