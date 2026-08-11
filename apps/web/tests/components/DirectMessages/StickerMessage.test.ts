/// @vitest-environment jsdom

import { StickerMessage } from '@dimensiondev/ui/StickerMessage';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

afterEach(cleanup);

const labelProps = {
    unsupportedMessageLabel: 'Unsupported message',
    previewLabel: 'Preview sticker',
    stickerAltLabel: 'Sticker',
};

describe('StickerMessage', () => {
    test('falls back to the metadata resource and opens it in the preview', () => {
        const onPreview = vi.fn();
        render(
            createElement(StickerMessage, {
                url: 'https://cdn.example/sticker.webp',
                fallbackUrl: 'https://origin.example/sticker.webp',
                onPreview,
                ...labelProps,
            }),
        );

        fireEvent.error(screen.getByRole('img', { name: 'Sticker' }));

        const image = screen.getByRole<HTMLImageElement>('img', { name: 'Sticker' });
        expect(image.src).toBe('https://origin.example/sticker.webp');
        fireEvent.click(screen.getByRole('button', { name: 'Preview sticker' }));
        expect(onPreview).toHaveBeenCalledWith('https://origin.example/sticker.webp');
    });

    test('shows the unsupported fallback when all resources fail', () => {
        render(
            createElement(StickerMessage, {
                url: 'https://cdn.example/sticker.webp',
                fallbackUrl: 'https://origin.example/sticker.webp',
                onPreview: vi.fn(),
                ...labelProps,
            }),
        );

        fireEvent.error(screen.getByRole('img', { name: 'Sticker' }));
        fireEvent.error(screen.getByRole('img', { name: 'Sticker' }));

        expect(screen.getByText('Unsupported message')).toBeTruthy();
    });
});
