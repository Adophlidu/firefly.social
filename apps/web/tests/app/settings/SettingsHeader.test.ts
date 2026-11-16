import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { SettingsHeader } from '#/app/[locale]/(settings)/components/SettingsHeader.js';

const { navigationState } = vi.hoisted(() => ({
    navigationState: { pathname: '/settings' },
}));

vi.mock('@lingui/react/macro', () => createLinguiMacroMock());
vi.mock('@lingui/core/macro', () => ({ t: (strings: TemplateStringsArray) => strings[0] }));
vi.mock('@dimensiondev/ui/IconButton', () => ({
    IconButton: ({ label }: { label: string }) => createElement('button', { 'aria-label': label }),
}));
vi.mock('next/navigation.js', () => ({
    usePathname: () => navigationState.pathname,
}));
vi.mock('#/store/useNavigatorStore.js', () => ({
    useNavigatorState: () => ({ updateSidebarOpen: vi.fn() }),
}));

function renderAt(pathname: string) {
    navigationState.pathname = pathname;
    return renderToStaticMarkup(createElement(SettingsHeader));
}

afterEach(() => {
    navigationState.pathname = '/settings';
});

describe('SettingsHeader', () => {
    // Prerendered pages are server-rendered under the /{locale}/... route the proxy rewrites to,
    // so usePathname() is locale-prefixed during SSR and bare after hydration.
    test.each(['/en/settings', '/zh-Hans/settings'])(
        'renders the same header for %s as for /settings',
        (ssrPathname) => {
            const clientHtml = renderAt('/settings');

            expect(clientHtml).toContain('<header');
            expect(renderAt(ssrPathname)).toBe(clientHtml);
        },
    );

    test.each(['/settings/general', '/en/settings/general'])('renders nothing on %s', (pathname) => {
        expect(renderAt(pathname)).toBe('');
    });
});
