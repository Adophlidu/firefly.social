/// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { BioMarkup } from '#/components/Markup/BioMarkup.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

// Stub the firefly services so the provider / next-auth import graph stays out of
// the test — the assertions below only need the entity tokens + the plain path.
vi.mock('#/components/Markup/fireflyMarkupServices.js', () => ({
    makeFireflyMarkupServices: () => ({
        LinkComponent: ({ children }: { children: unknown }) => children,
        renderMention: (m: { raw: string }) => createElement('span', { 'data-mention': '' }, m.raw),
    }),
    profileMentionFacets: () => undefined,
}));

afterEach(cleanup);

const PROFILE = { source: Source.Twitter } as Profile;

describe('BioMarkup', () => {
    test('keeps inline bold / italic and renders entities', () => {
        const { container } = render(
            createElement(
                BioMarkup,
                { profile: PROFILE, source: Source.Twitter },
                'building **cool** things — follow @alice and $DEGEN #web3',
            ),
        );
        expect(container.querySelector('strong')?.textContent).toBe('cool');
        expect(container.querySelector('[data-mention]')?.textContent).toBe('@alice');
        expect(container.textContent).toContain('$DEGEN');
        expect(container.textContent).toContain('#web3');
    });

    test('renders paragraphs only — drops heading / list blocks', () => {
        const { container } = render(
            createElement(
                BioMarkup,
                { profile: PROFILE, source: Source.Twitter },
                '# Heading\n\nreal bio line\n\n- item one\n- item two',
            ),
        );
        expect(container.querySelector('h1')).toBeNull();
        expect(container.querySelector('ul')).toBeNull();
        expect(container.textContent).toContain('real bio line');
        expect(container.textContent).not.toContain('item one');
    });

    test('a single newline becomes a line break', () => {
        const { container } = render(
            createElement(BioMarkup, { profile: PROFILE, source: Source.Twitter }, 'line one\nline two'),
        );
        expect(container.querySelectorAll('br')).toHaveLength(1);
    });

    test('plainLinks renders links as plain formatted text, no anchors', () => {
        const { container } = render(
            createElement(
                BioMarkup,
                { profile: PROFILE, source: Source.Twitter, plainLinks: true },
                'site https://example.com/very/long/path/here',
            ),
        );
        expect(container.querySelector('a')).toBeNull();
        expect(container.textContent).not.toContain('/very/long/path/here');
    });

    test('renders nothing for empty content', () => {
        const { container } = render(
            createElement(BioMarkup, { profile: PROFILE, source: Source.Twitter, children: '' }),
        );
        expect(container.innerHTML).toBe('');
    });
});
