/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, forwardRef, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { FeedLinkPrefetchContext } from '#/contexts/FeedLinkPrefetchContext.js';
import { Link } from '#/esm/Link.js';

vi.mock('next/link.js', () => ({
    default: forwardRef<HTMLAnchorElement, { children?: ReactNode; href: string; prefetch?: boolean | null }>(
        function TestNextLink({ children, href, prefetch, ...props }, ref) {
            return createElement('a', { ...props, ref, href, 'data-prefetch': String(prefetch) }, children);
        },
    ),
}));

function renderLink(props: { prefetch?: boolean }, inFeed: boolean) {
    const link = createElement(Link, { href: '/profile/1', ...props }, 'Alice');
    render(inFeed ? createElement(FeedLinkPrefetchContext.Provider, { value: true }, link) : link);
    return screen.getByText('Alice');
}

describe('Link', () => {
    afterEach(cleanup);

    test('keeps the default prefetch outside a feed', () => {
        expect(renderLink({}, false).dataset.prefetch).toBe('undefined');
    });

    test('waits for intent inside a feed', () => {
        const anchor = renderLink({}, true);
        expect(anchor.dataset.prefetch).toBe('false');

        fireEvent.mouseEnter(anchor);
        expect(anchor.dataset.prefetch).toBe('null');
    });

    test.each(['focus', 'touchStart'] as const)('treats %s as intent', (event) => {
        const anchor = renderLink({}, true);
        fireEvent[event](anchor);
        expect(anchor.dataset.prefetch).toBe('null');
    });

    test('respects an explicit prefetch inside a feed', () => {
        expect(renderLink({ prefetch: true }, true).dataset.prefetch).toBe('true');
        cleanup();
        expect(renderLink({ prefetch: false }, true).dataset.prefetch).toBe('false');
    });

    test('still calls the caller handlers', () => {
        const onMouseEnter = vi.fn();
        render(
            createElement(
                FeedLinkPrefetchContext.Provider,
                { value: true },
                createElement(Link, { href: '/profile/1', onMouseEnter }, 'Bob'),
            ),
        );
        fireEvent.mouseEnter(screen.getByText('Bob'));
        expect(onMouseEnter).toHaveBeenCalledTimes(1);
    });
});
