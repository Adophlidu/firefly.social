/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { CardLoupeImage } from '#/components/Cards/shared/CardLoupeImage.js';

vi.mock('#/esm/Image.js', () => ({
    // eslint-disable-next-line @next/next/no-img-element
    Image: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const SRC = 'https://example.com/graded-cards-renders/1/nft_image.jpg';

const preloads: Array<{ src: string; onload: (() => void) | null }> = [];

class FakeImage {
    onload: (() => void) | null = null;
    private value = '';
    constructor() {
        preloads.push(this);
    }
    get src() {
        return this.value;
    }
    set src(value: string) {
        this.value = value;
    }
}

function renderLoupe() {
    render(<CardLoupeImage src={SRC} alt="Front of Steelix" zoom={2} lensSize={100} />);
    const stage = screen.getByTestId('card-loupe-stage');
    // A 400px square stage at (100, 50); the image has not decoded, so the whole box is the picture.
    stage.getBoundingClientRect = () =>
        ({ left: 100, top: 50, width: 400, height: 400, right: 500, bottom: 450, x: 100, y: 50 }) as DOMRect;
    return stage;
}

beforeEach(() => {
    preloads.length = 0;
    vi.stubGlobal('Image', FakeImage);
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe('CardLoupeImage', () => {
    test('a mouse over the image shows the lens on the point under the cursor', () => {
        const stage = renderLoupe();
        fireEvent.pointerEnter(stage, { pointerType: 'mouse', clientX: 300, clientY: 250 });
        fireEvent.pointerMove(stage, { pointerType: 'mouse', clientX: 300, clientY: 250 });

        const lens = screen.getByTestId('card-loupe-lens');
        // (200 * 2) - 50 = 350
        expect(lens.style.backgroundPosition).toBe('-350px -350px');
        expect(lens.style.backgroundSize).toBe('800px 800px');
        // Centred on the cursor.
        expect(lens.style.left).toBe('250px');
        expect(lens.style.top).toBe('200px');
    });

    test('leaving the image hides the lens', () => {
        const stage = renderLoupe();
        fireEvent.pointerMove(stage, { pointerType: 'mouse', clientX: 300, clientY: 250 });
        expect(screen.queryByTestId('card-loupe-lens')).toBeTruthy();

        fireEvent.pointerLeave(stage, { pointerType: 'mouse', clientX: 600, clientY: 250 });
        expect(screen.queryByTestId('card-loupe-lens')).toBeNull();
    });

    test('a touch pointer never shows the lens', () => {
        const stage = renderLoupe();
        fireEvent.pointerEnter(stage, { pointerType: 'touch', clientX: 300, clientY: 250 });
        fireEvent.pointerDown(stage, { pointerType: 'touch', pointerId: 1, clientX: 300, clientY: 250 });
        fireEvent.pointerMove(stage, { pointerType: 'touch', pointerId: 1, clientX: 320, clientY: 260 });
        fireEvent.pointerUp(stage, { pointerType: 'touch', pointerId: 1, clientX: 320, clientY: 260 });

        expect(screen.queryByTestId('card-loupe-lens')).toBeNull();
    });

    test('the original is requested only after the first pointerenter, then used by the lens', () => {
        const stage = renderLoupe();
        expect(preloads).toHaveLength(0);

        fireEvent.pointerEnter(stage, { pointerType: 'mouse', clientX: 300, clientY: 250 });
        fireEvent.pointerEnter(stage, { pointerType: 'mouse', clientX: 300, clientY: 250 });
        expect(preloads).toHaveLength(1);
        expect(preloads[0]?.src).toBe(SRC);

        fireEvent.pointerMove(stage, { pointerType: 'mouse', clientX: 300, clientY: 250 });
        const img = screen.getByRole('img', { name: 'Front of Steelix' }) as HTMLImageElement;
        expect(screen.getByTestId('card-loupe-lens').style.backgroundImage).toContain(img.src);
    });

    test('a double tap zooms in on the tapped point', () => {
        const stage = renderLoupe();
        const tap = (timeStamp: number) => {
            fireEvent.pointerDown(stage, { pointerType: 'touch', pointerId: 1, clientX: 400, clientY: 250 });
            fireEvent.pointerUp(stage, { pointerType: 'touch', pointerId: 1, clientX: 400, clientY: 250, timeStamp });
        };
        tap(1000);
        tap(1100);

        // 100px right of the centre at 2x: translate = 100 * (1 - 2) = -100.
        expect(screen.getByTestId('card-loupe-transform').style.transform).toBe('translate(-100px, 0px) scale(2)');
        expect(preloads).toHaveLength(1);
    });
});
