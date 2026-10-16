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
    test('renders the animated outline glyph when Chat is not selected', () => {
        const { container } = render(createElement(ChatMenu, { isSelected: false, collapsed: false }));
        const icons = container.querySelectorAll('svg');

        expect(icons).toHaveLength(1);
        expect(icons[0]?.getAttribute('class')).toBe('sidebar-menu-icon smi-chat');
        expect(icons[0]?.getAttribute('stroke')).toBe('currentColor');
        expect(icons[0]?.getAttribute('fill')).toBe('none');
    });

    test('renders only the filled icon when Chat is selected', () => {
        const { container } = render(createElement(ChatMenu, { isSelected: true, collapsed: false }));
        const icons = container.querySelectorAll('svg');

        expect(icons).toHaveLength(1);
        expect(icons[0]?.getAttribute('class')).toBeNull();
        expect(icons[0]?.querySelector('path')?.getAttribute('fill')).toBe('currentColor');
    });
});
