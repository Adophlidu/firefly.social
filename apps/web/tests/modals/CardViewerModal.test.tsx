/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { CardViewerModal } from '#/modals/CardViewerModal/CardViewerModal.js';
import { type CardViewerModalOpenProps, CardViewerModalRef } from '#/modals/CardViewerModal/refs.js';

vi.mock('#/components/Cards/shared/CardLoupeImage.js', () => ({
    CardLoupeImage: ({ src, alt }: { src: string; alt: string }) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img data-testid="card-viewer-stage" src={src} alt={alt} />
    ),
}));
vi.mock('#/esm/Image.js', () => ({
    // eslint-disable-next-line @next/next/no-img-element
    Image: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const FRONT = { src: 'https://example.com/front.jpg', alt: 'Front of Steelix' };
const BACK = { src: 'https://example.com/back.jpg', alt: 'Back of Steelix' };

function openModal(props: CardViewerModalOpenProps) {
    render(<CardViewerModal ref={CardViewerModalRef.register} />);
    let closed: Promise<void> = Promise.resolve();
    act(() => {
        closed = CardViewerModalRef.openAndWaitForClose(props);
    });
    return closed;
}

function stageSrc() {
    return screen.getByTestId('card-viewer-stage').getAttribute('src');
}

beforeEach(() => {
    // The shared Modal restores the scroll position on close; jsdom does not implement it.
    window.scrollTo = vi.fn();
});

afterEach(() => {
    cleanup();
});

describe('CardViewerModal', () => {
    test('opens on the given index', async () => {
        openModal({ images: [FRONT, BACK], index: 1, title: 'Steelix' });

        expect(await screen.findByTestId('card-viewer-stage')).toBeTruthy();
        expect(stageSrc()).toBe(BACK.src);
        expect(screen.getByRole('button', { name: BACK.alt }).getAttribute('aria-pressed')).toBe('true');
    });

    test('thumbnails switch the image', async () => {
        openModal({ images: [FRONT, BACK] });
        await screen.findByTestId('card-viewer-stage');
        expect(stageSrc()).toBe(FRONT.src);

        fireEvent.click(screen.getByRole('button', { name: BACK.alt }));
        expect(stageSrc()).toBe(BACK.src);
        fireEvent.click(screen.getByRole('button', { name: FRONT.alt }));
        expect(stageSrc()).toBe(FRONT.src);
    });

    test('the arrow keys switch the image', async () => {
        openModal({ images: [FRONT, BACK] });
        const close = await screen.findByRole('button', { name: 'Close' });

        fireEvent.keyDown(close, { key: 'ArrowRight' });
        expect(stageSrc()).toBe(BACK.src);
        fireEvent.keyDown(close, { key: 'ArrowRight' });
        expect(stageSrc()).toBe(BACK.src);
        fireEvent.keyDown(close, { key: 'ArrowLeft' });
        expect(stageSrc()).toBe(FRONT.src);

        // The arrows also work when the focus is outside the panel.
        fireEvent.keyDown(document.body, { key: 'ArrowRight' });
        expect(stageSrc()).toBe(BACK.src);
    });

    test('a single image has no thumbnails', async () => {
        openModal({ images: [FRONT] });
        await screen.findByTestId('card-viewer-stage');

        expect(screen.queryByRole('button', { name: FRONT.alt })).toBeNull();
    });

    test('the close button closes the viewer', async () => {
        const closed = openModal({ images: [FRONT, BACK], title: 'Steelix' });
        fireEvent.click(await screen.findByRole('button', { name: 'Close' }));

        await expect(closed).resolves.toBeUndefined();
    });
});
