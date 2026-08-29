/// @vitest-environment jsdom

import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

const { prefetchValues } = vi.hoisted(() => ({
    prefetchValues: [] as Array<boolean | null | undefined>,
}));

vi.mock('#/components/Link.js', () => ({
    Link: ({ children, prefetch, ...props }: { children?: ReactNode; prefetch?: boolean | null }) => {
        prefetchValues.push(prefetch);
        return createElement('a', props, children);
    },
}));
import { IntentPrefetchLink, NoPrefetchLink } from '#/components/HomeTab/IntentPrefetchLink.js';

afterEach(() => {
    cleanup();
    prefetchValues.length = 0;
});

describe('IntentPrefetchLink', () => {
    test.each(['mouseEnter', 'focus', 'touchStart'] as const)('arms full-route prefetch after %s', (eventName) => {
        const { getByRole } = render(createElement(IntentPrefetchLink, { href: '/posts' }, 'Posts'));

        expect(prefetchValues.at(-1)).toBe(false);
        fireEvent[eventName](getByRole('link'));
        expect(prefetchValues.at(-1)).toBe(true);
    });

    test('dedupes repeated intent for the same destination', () => {
        const { getByRole } = render(createElement(IntentPrefetchLink, { href: '/posts' }, 'Posts'));

        fireEvent.mouseEnter(getByRole('link'));
        fireEvent.focus(getByRole('link'));

        expect(prefetchValues.filter(Boolean)).toHaveLength(1);
    });

    test('requires fresh intent when the reused tab changes destination', () => {
        const view = render(createElement(IntentPrefetchLink, { href: '/posts' }, 'Posts'));

        fireEvent.mouseEnter(view.getByRole('link'));
        expect(prefetchValues.at(-1)).toBe(true);

        view.rerender(createElement(IntentPrefetchLink, { href: '/predictions' }, 'Prediction'));
        expect(prefetchValues.at(-1)).toBe(false);

        fireEvent.mouseEnter(view.getByRole('link'));
        expect(prefetchValues.at(-1)).toBe(true);
    });

    test('keeps Following links explicitly unprefetched', () => {
        render(createElement(NoPrefetchLink, { href: '/following/posts' }, 'Following'));

        expect(prefetchValues.at(-1)).toBe(false);
    });
});
