/// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { GachaFlowHost } from '#/components/Cards/Gacha/GachaFlowHost.js';
import type { CardPack } from '@dimensiondev/renaiss/types';
import { useGachaFlowStore } from '#/store/useGachaFlowStore.js';

const mocks = vi.hoisted(() => ({ finishVideo: vi.fn() }));

vi.mock('#/hooks/cards/useGachaPullFlow.js', () => ({ finishGachaVideo: mocks.finishVideo }));

const PACK: CardPack = {
    id: 'pack-1',
    slug: 'summer',
    name: 'Summer',
    packType: 'v3',
    stage: 'active',
    description: '',
    author: '',
    priceInUsdt: '28000000000000000000',
    expectedValueInUsd: '3000',
    featuredCardFmvInUsd: null,
    packBannerVideoUrl: null,
    gachaMachineVideoUrl: null,
    gachaRippingPackAnimationVideoUrl: 'https://x/rip.mp4',
    onChainPackId: '0x1',
    vendingMachineAddress: '0x2',
};

function setPhase(phase: ReturnType<typeof useGachaFlowStore.getState>['phase']) {
    act(() => useGachaFlowStore.getState().update({ phase }));
}

beforeEach(() => {
    vi.clearAllMocks();
    useGachaFlowStore.getState().reset();
    useGachaFlowStore.getState().update({ pack: PACK, quantity: 5, progress: 2 });
    document.body.style.overflow = '';
});

afterEach(cleanup);

describe('GachaFlowHost', () => {
    test('registers itself so the flow knows the animation can play', () => {
        const { unmount } = render(<GachaFlowHost />);
        expect(useGachaFlowStore.getState().hostMounted).toBe(true);
        unmount();
        expect(useGachaFlowStore.getState().hostMounted).toBe(false);
    });

    test('plays the animation while pulling and offers Skip once the result is in', () => {
        render(<GachaFlowHost />);
        expect(screen.queryByRole('dialog')).toBeNull();

        setPhase('pulling');
        expect(screen.getByRole('dialog')).toBeTruthy();
        expect(screen.getByText('Opening the pack...')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull();

        setPhase('rip-video');
        fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
        expect(mocks.finishVideo).toHaveBeenCalledTimes(1);

        setPhase('result');
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    test('renders nothing for a pack without a rip animation', () => {
        useGachaFlowStore.getState().update({ pack: { ...PACK, gachaRippingPackAnimationVideoUrl: null } });
        render(<GachaFlowHost />);
        setPhase('pulling');
        expect(screen.queryByRole('dialog')).toBeNull();
    });
});

describe('RipAnimationOverlay', () => {
    function renderWithPage(buttonDisabled: boolean) {
        return render(
            <>
                <h2 tabIndex={-1} data-rip-focus-fallback>
                    Summer
                </h2>
                <button type="button" disabled={buttonDisabled}>
                    Rip
                </button>
                <GachaFlowHost />
            </>,
        );
    }

    test('locks the page scroll while open', () => {
        document.body.style.overflow = 'auto';
        render(<GachaFlowHost />);

        setPhase('pulling');
        expect(document.body.style.overflow).toBe('hidden');

        setPhase('result');
        expect(document.body.style.overflow).toBe('auto');
    });

    test('hands focus back to the rip button when it is enabled', () => {
        renderWithPage(false);
        screen.getByRole('button', { name: 'Rip' }).focus();

        setPhase('pulling');
        expect(document.activeElement).toBe(screen.getByRole('dialog'));

        setPhase('idle');
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Rip' }));
    });

    test('falls back to the pack title when the rip button is disabled', () => {
        const view = renderWithPage(false);
        screen.getByRole('button', { name: 'Rip' }).focus();
        setPhase('pulling');

        view.rerender(
            <>
                <h2 tabIndex={-1} data-rip-focus-fallback>
                    Summer
                </h2>
                <button type="button" disabled>
                    Rip
                </button>
                <GachaFlowHost />
            </>,
        );
        setPhase('result');
        expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Summer' }));
    });
});
