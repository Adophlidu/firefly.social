import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { TextLink } from '#/app/[locale]/(settings)/components/TextLink.js';

const { navigationState } = vi.hoisted(() => ({
    navigationState: { pathname: '/settings/general' },
}));

vi.mock('next/navigation.js', () => ({
    usePathname: () => navigationState.pathname,
}));
vi.mock('#/components/Link.js', () => ({
    Link: ({ className, children }: { className?: string; children?: ReactNode }) =>
        createElement('a', { className }, children),
}));

function renderAt(pathname: string) {
    navigationState.pathname = pathname;
    return renderToStaticMarkup(
        createElement(TextLink, {
            name: 'Connected Accounts',
            link: '/settings/connected',
            relatedLinks: ['/settings/mutes'],
        }),
    );
}

afterEach(() => {
    navigationState.pathname = '/settings/general';
});

describe('TextLink', () => {
    test.each([
        ['/settings/connected', '/zh-Hans/settings/connected'],
        ['/settings/mutes/farcaster/profiles', '/en/settings/mutes/farcaster/profiles'],
    ])('highlights the same way on %s and its prerendered %s', (clientPathname, ssrPathname) => {
        const clientHtml = renderAt(clientPathname);

        expect(clientHtml).toContain('font-bold');
        expect(renderAt(ssrPathname)).toBe(clientHtml);
    });

    test('does not highlight an unrelated settings page', () => {
        expect(renderAt('/en/settings/general')).toContain('font-normal');
    });
});
