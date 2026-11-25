/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode, useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { DockPlacement } from '#/helpers/resolveDockLayout.js';

vi.mock('@dimensiondev/ui/Tooltip', () => ({
    Tooltip: ({ children }: { children: ReactNode }) => children,
}));

import { DockPanel } from '#/components/DockPanel.js';

const panel: DockPlacement = { type: 'panel', column: 0 };
const launcher: DockPlacement = { type: 'launcher', index: 0, right: 0, bottom: 16 };

/** Like a host: minimize and restore move the window between the panel and its launcher. */
function Host({ initial }: { initial: DockPlacement }) {
    const [placement, setPlacement] = useState(initial);
    return createElement(DockPanel, {
        placement,
        label: 'Firefly AI',
        icon: null,
        title: 'Firefly AI',
        launcherContent: null,
        onMinimize: () => setPlacement(launcher),
        onRestore: () => setPlacement(panel),
        onClose: vi.fn(),
        children: createElement('input', { 'aria-label': 'Inside' }),
    });
}

afterEach(cleanup);

describe('DockPanel', () => {
    test('moves focus to the launcher when minimized', () => {
        render(createElement(Host, { initial: panel }));
        const minimize = screen.getByRole('button', { name: 'Minimize' });
        minimize.focus();

        fireEvent.click(minimize);

        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Firefly AI' }));
    });

    test('moves focus into the window when restored from its launcher', () => {
        render(createElement(Host, { initial: launcher }));
        const button = screen.getByRole('button', { name: 'Firefly AI' });
        button.focus();

        fireEvent.click(button);

        expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Firefly AI' }));
    });

    test('leaves focus alone on a placement change it did not cause', () => {
        const { rerender } = render(
            createElement(DockPanel, {
                placement: panel,
                label: 'Firefly AI',
                icon: null,
                title: 'Firefly AI',
                launcherContent: null,
                onMinimize: vi.fn(),
                onRestore: vi.fn(),
                onClose: vi.fn(),
                children: null,
            }),
        );

        rerender(
            createElement(DockPanel, {
                placement: launcher,
                label: 'Firefly AI',
                icon: null,
                title: 'Firefly AI',
                launcherContent: null,
                onMinimize: vi.fn(),
                onRestore: vi.fn(),
                onClose: vi.fn(),
                children: null,
            }),
        );

        expect(document.activeElement).toBe(document.body);
    });

    test('offers Close only to a window that handles it', () => {
        const props = {
            placement: panel,
            label: 'Firefly AI',
            icon: null,
            title: 'Firefly AI',
            launcherContent: null,
            onMinimize: vi.fn(),
            onRestore: vi.fn(),
            children: null,
        };
        const onClose = vi.fn();
        const { rerender } = render(createElement(DockPanel, { ...props, onClose }));

        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(onClose).toHaveBeenCalledOnce();

        rerender(createElement(DockPanel, props));
        expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Minimize' })).toBeTruthy();
    });

    test('a window hidden below the edge goes straight into its launcher, unanimated', () => {
        const props = {
            label: 'Firefly AI',
            icon: null,
            title: 'Firefly AI',
            launcherContent: null,
            onMinimize: vi.fn(),
            onRestore: vi.fn(),
            children: null,
        };
        const { rerender } = render(createElement(DockPanel, { ...props, placement: panel }));
        // Covered by an open single-column wallet: slides below the bottom edge, opaque.
        rerender(createElement(DockPanel, { ...props, placement: { type: 'hidden' } }));
        const section = screen.getByRole('region', { hidden: true });
        expect(section.style.transform).toBe('translateY(100%)');

        // The layout gained a column and made it a launcher.
        rerender(createElement(DockPanel, { ...props, placement: launcher }));
        expect(section.style.transition).toBe('none');
        expect(section.style.opacity).toBe('0');
        expect(section.style.transform).toContain('scale(');
    });

    test('a minimized window still animates into its launcher', () => {
        render(createElement(Host, { initial: panel }));
        fireEvent.click(screen.getByRole('button', { name: 'Minimize' }));
        const section = screen.getByRole('region', { hidden: true });
        expect(section.style.transition).not.toBe('none');
        expect(section.style.transform).toContain('scale(');
    });
});
