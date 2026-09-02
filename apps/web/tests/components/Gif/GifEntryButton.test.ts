/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { GifEntryButton } from '#/components/Gif/GifEntryButton.js';
import { captureGifClickEvent } from '#/providers/telemetry/captureClickEvent.js';

const { mountCount } = vi.hoisted(() => ({ mountCount: { current: 0 } }));

vi.mock('@dimensiondev/assets/gif.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/ui/Tooltip', () => ({ Tooltip: ({ children }: { children: ReactNode }) => children }));
vi.mock('#/providers/telemetry/captureClickEvent.js', () => ({ captureGifClickEvent: vi.fn() }));
vi.mock('#/components/Gif/ComposeGifPicker.js', () => ({
    ComposeGifPicker: ({ onClose }: { onClose: () => void }) => {
        mountCount.current += 1;
        return createElement(
            'button',
            { type: 'button', 'data-testid': 'compose-gif-picker', onClick: onClose },
            'picker',
        );
    },
}));

afterEach(() => {
    cleanup();
    mountCount.current = 0;
    vi.clearAllMocks();
});

describe('GifEntryButton', () => {
    test('keeps the picker unmounted until the button is pressed', () => {
        render(createElement(GifEntryButton, {}));

        expect(screen.queryByTestId('compose-gif-picker')).toBeNull();
        expect(mountCount.current).toBe(0);
    });

    test('opens the picker and reports the click to telemetry', () => {
        render(createElement(GifEntryButton, {}));

        fireEvent.click(screen.getAllByRole('button')[0]);

        expect(screen.getByTestId('compose-gif-picker')).toBeTruthy();
        expect(captureGifClickEvent).toHaveBeenCalledOnce();
    });

    test('remounts the picker on every open, so each one starts fresh', () => {
        render(createElement(GifEntryButton, {}));
        const entry = screen.getAllByRole('button')[0];

        fireEvent.click(entry);
        fireEvent.click(screen.getByTestId('compose-gif-picker'));
        expect(screen.queryByTestId('compose-gif-picker')).toBeNull();

        fireEvent.click(entry);
        expect(mountCount.current).toBe(2);
    });
});
