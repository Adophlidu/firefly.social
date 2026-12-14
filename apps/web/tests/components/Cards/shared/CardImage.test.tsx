/// @vitest-environment jsdom

import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { CardImage } from '#/components/Cards/shared/CardImage.js';

vi.mock('#/esm/Image.js', () => ({
    Image: ({ src, alt, onError }: { src: string; alt: string; onError?: () => void }) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} onError={onError} />
    ),
}));

const FOLDER = 'https://cdn.test/graded-cards-renders/PSA1';
const RENDER = `${FOLDER}/nft_image_silver.jpg`;
const CUTOUT = `${FOLDER}/nft_image_standalone_silver.png`;

afterEach(cleanup);

function getImage(container: HTMLElement) {
    return container.querySelector('img');
}

describe('CardImage', () => {
    test('shows the render on the dark box by default', () => {
        const { container } = render(<CardImage src={RENDER} alt="Card" />);

        expect(getImage(container)?.getAttribute('src')).toBe(RENDER);
        expect(container.firstElementChild?.className).toContain('bg-gradient-to-b');
    });

    test('standalone shows the cut-out without the dark box', () => {
        const { container } = render(<CardImage src={RENDER} alt="Card" standalone />);

        expect(getImage(container)?.getAttribute('src')).toBe(CUTOUT);
        expect(container.firstElementChild?.className).not.toContain('bg-gradient-to-b');
    });

    test('standalone falls back to the render on the dark box when the cut-out fails', () => {
        const { container } = render(<CardImage src={RENDER} alt="Card" standalone />);

        fireEvent.error(getImage(container)!);

        expect(getImage(container)?.getAttribute('src')).toBe(RENDER);
        expect(container.firstElementChild?.className).toContain('bg-gradient-to-b');

        fireEvent.error(getImage(container)!);
        expect(getImage(container)).toBeNull();
    });

    test('standalone uses the render directly for back images and unknown URLs', () => {
        const back = `${FOLDER}/nft_image_back.jpg`;
        const { container, rerender } = render(<CardImage src={back} alt="Card" standalone />);
        expect(getImage(container)?.getAttribute('src')).toBe(back);

        rerender(<CardImage src="https://example.com/front.png" alt="Card" standalone />);
        expect(getImage(container)?.getAttribute('src')).toBe('https://example.com/front.png');
        expect(container.firstElementChild?.className).toContain('bg-gradient-to-b');
    });
});
