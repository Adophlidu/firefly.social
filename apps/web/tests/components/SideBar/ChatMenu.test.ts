/// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { createElement, type ReactElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { PassthroughComponent } from '@tests/fixtures/components.js';
import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { ChatMenu } from '#/components/SideBar/ChatMenu.js';

vi.mock('@lingui/react/macro', () => createLinguiMacroMock());

vi.mock('@dimensiondev/ui/BaseMenuItem', () => ({
    BaseMenuItem: ({ icon }: { icon: ReactElement }) => icon,
}));

vi.mock('next/navigation.js', () => ({
    usePathname: () => '/chat',
}));

vi.mock('#/components/Link.js', () => ({ Link: PassthroughComponent }));

afterEach(() => {
    cleanup();
});

describe('ChatMenu', () => {
    test('uses the outline icon when Chat is not selected', () => {
        const { container } = render(createElement(ChatMenu, { isSelected: false, collapsed: false }));
        const [outline, solid] = container.querySelectorAll('svg');

        expect(outline?.getAttribute('class')).toBe('block group-hover:hidden');
        expect(solid?.getAttribute('class')).toBe('hidden group-hover:block');
        expect(solid?.getAttribute('fill')).toBe('currentColor');
    });

    test('uses the solid icon when Chat is selected', () => {
        const { container } = render(createElement(ChatMenu, { isSelected: true, collapsed: false }));
        const [outline, solid] = container.querySelectorAll('svg');

        expect(outline?.getAttribute('class')).toBe('hidden');
        expect(solid?.getAttribute('class')).toBe('block');
        expect(solid?.getAttribute('fill')).toBe('currentColor');
    });
});
