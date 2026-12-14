/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { CARD_FLIP_INTERVAL, CardFlipViewer } from '#/components/Cards/Card/CardFlipViewer.js';

const mocks = vi.hoisted(() => ({ openCardViewerModal: vi.fn() }));

vi.mock('#/controllers/openCardViewerModal.js', () => ({ openCardViewerModal: mocks.openCardViewerModal }));
vi.mock('#/components/Cards/shared/CardImage.js', () => ({
    CardImage: ({ src, alt }: { src?: string | null; alt: string; children?: ReactNode }) =>
        src ? <img src={src} alt={alt} /> : null,
}));
vi.mock('@dimensiondev/assets/magnifier.svg', () => ({ default: () => null }));

const FRONT = 'https://example.com/front.jpg';
const BACK = 'https://example.com/back.jpg';

function stageFace() {
    return screen.getByTestId('card-flip-stage').getAttribute('data-face');
}

beforeEach(() => {
    vi.useFakeTimers();
    mocks.openCardViewerModal.mockReset();
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe('CardFlipViewer', () => {
    test('flips between the faces every 5 seconds', () => {
        render(<CardFlipViewer frontImageUrl={FRONT} backImageUrl={BACK} name="Steelix" />);
        expect(stageFace()).toBe('front');

        act(() => vi.advanceTimersByTime(CARD_FLIP_INTERVAL));
        expect(stageFace()).toBe('back');

        act(() => vi.advanceTimersByTime(CARD_FLIP_INTERVAL));
        expect(stageFace()).toBe('front');
    });

    test('a thumbnail click locks that face and stops the auto flip', () => {
        render(<CardFlipViewer frontImageUrl={FRONT} backImageUrl={BACK} name="Steelix" />);

        fireEvent.click(screen.getByRole('button', { name: 'Show back of Steelix' }));
        expect(stageFace()).toBe('back');
        expect(screen.getByRole('button', { name: 'Show back of Steelix' }).getAttribute('aria-pressed')).toBe('true');

        act(() => vi.advanceTimersByTime(CARD_FLIP_INTERVAL * 4));
        expect(stageFace()).toBe('back');
    });

    test('zoom opens the card viewer on the current face', () => {
        render(<CardFlipViewer frontImageUrl={FRONT} backImageUrl={BACK} name="Steelix" />);
        fireEvent.click(screen.getByRole('button', { name: 'Show back of Steelix' }));
        fireEvent.click(screen.getByRole('button', { name: 'Zoom' }));

        expect(mocks.openCardViewerModal).toHaveBeenCalledWith({
            images: [
                { src: FRONT, alt: 'Front of Steelix' },
                { src: BACK, alt: 'Back of Steelix' },
            ],
            index: 1,
            title: 'Steelix',
        });
    });

    test('without a back image there is no flip and a single thumbnail', () => {
        render(<CardFlipViewer frontImageUrl={FRONT} backImageUrl={null} name="Steelix" />);

        act(() => vi.advanceTimersByTime(CARD_FLIP_INTERVAL * 2));
        expect(stageFace()).toBe('front');
        expect(screen.queryByRole('button', { name: 'Show back of Steelix' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Show front of Steelix' })).toBeTruthy();
    });
});
