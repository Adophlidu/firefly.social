import { createElement, createRef, type Ref } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { MentionLink, type MentionLinkLinkProps } from '#/MentionLink.js';

describe('MentionLink', () => {
    it('forwards ref to the link so a wrapping Tippy can attach', () => {
        let received: Ref<HTMLAnchorElement> | undefined;
        const LinkComponent = ({ ref, href, children }: MentionLinkLinkProps) => {
            received = ref;
            return createElement('a', { href }, children);
        };
        const ref = createRef<HTMLAnchorElement>();

        const html = renderToStaticMarkup(
            createElement(MentionLink, { handle: 'heyibinance', href: '/profile/x/heyibinance', LinkComponent, ref }),
        );

        expect(html).toBe('<a href="/profile/x/heyibinance">@heyibinance</a>');
        expect(received).toBe(ref);
    });
});
