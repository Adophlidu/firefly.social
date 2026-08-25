/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { IfPathname } from '#/components/IfPathname.js';

const { navigationState } = vi.hoisted(() => ({
    navigationState: { pathname: '/' },
}));

vi.mock('#/esm/navigation.js', () => ({
    usePathname: () => navigationState.pathname,
}));

// Keep the assertion on the render triggered by the pathname change. The bug was
// that ordinary routes only matched after this passive effect ran.
vi.mock('@dimensiondev/hooks/useUpdateEffect', () => ({
    useUpdateEffect: () => undefined,
}));

afterEach(() => {
    cleanup();
    navigationState.pathname = '/';
});

describe('IfPathname', () => {
    test('matches an ordinary navigation in its first render', () => {
        const view = render(
            createElement(IfPathname, {
                isOneOf: ['/explore'],
                children: createElement('span', null, 'Explore'),
            }),
        );
        expect(screen.queryByText('Explore')).toBeNull();

        navigationState.pathname = '/explore/prediction/trending';
        view.rerender(
            createElement(IfPathname, {
                isOneOf: ['/explore'],
                children: createElement('span', null, 'Explore'),
            }),
        );

        expect(screen.getByText('Explore')).toBeTruthy();
    });

    test('keeps matching the underlying route while a photo preview is open', () => {
        navigationState.pathname = '/following/posts';
        const view = render(
            createElement(IfPathname, {
                isOneOf: ['/following'],
                children: createElement('span', null, 'Following'),
            }),
        );

        navigationState.pathname = '/post/twitter/123/photos/0';
        view.rerender(
            createElement(IfPathname, {
                isOneOf: ['/following'],
                children: createElement('span', null, 'Following'),
            }),
        );

        expect(screen.getByText('Following')).toBeTruthy();
    });
});
