/// @vitest-environment jsdom

import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { CardMediaVideo } from '#/components/Cards/shared/CardMediaVideo.js';

vi.mock('#/esm/Image.js', () => ({
    // eslint-disable-next-line @next/next/no-img-element
    Image: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const VIDEO = 'https://cdn.test/machine.mp4';
const POSTER = 'https://cdn.test/banner.webp';

afterEach(cleanup);

describe('CardMediaVideo', () => {
    test('plays a video over the poster image', () => {
        const { container } = render(<CardMediaVideo src={VIDEO} poster={POSTER} label="Pack" />);

        expect(container.querySelector('video')?.getAttribute('src')).toBe(VIDEO);
        expect(container.querySelector('img')?.getAttribute('src')).toBe(POSTER);
    });

    test('falls back to the poster when the video fails', () => {
        const { container } = render(<CardMediaVideo src={VIDEO} poster={POSTER} label="Pack" />);

        fireEvent.error(container.querySelector('video')!);

        expect(container.querySelector('video')).toBeNull();
        expect(container.querySelector('img')?.getAttribute('src')).toBe(POSTER);
    });

    test('shows the poster when there is no src', () => {
        const { container } = render(<CardMediaVideo src={null} poster={POSTER} label="Pack" />);

        expect(container.querySelector('img')?.getAttribute('src')).toBe(POSTER);
    });

    test('keeps the dark placeholder without a src or an image poster', () => {
        const { container } = render(<CardMediaVideo src={null} poster={VIDEO} label="Pack" />);

        expect(container.querySelector('img')).toBeNull();
        expect(container.querySelector('video')).toBeNull();
    });

    test('renders a non-video src as an image', () => {
        const { container } = render(<CardMediaVideo src={POSTER} label="Pack" />);

        expect(container.querySelector('video')).toBeNull();
        expect(container.querySelector('img')?.getAttribute('src')).toBe(POSTER);
    });
});
