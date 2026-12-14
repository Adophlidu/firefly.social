/// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { PackRipPanel } from '#/components/Cards/Pack/PackRipPanel.js';
import type { CardPackWithTiers } from '@dimensiondev/renaiss/types';
import { type GachaPullPhase, useGachaFlowStore } from '#/store/useGachaFlowStore.js';

vi.mock('#/components/Cards/Gacha/RipPackButton.js', () => ({ RipPackButton: () => <span>rip</span> }));
vi.mock('#/components/Cards/shared/CardMediaVideo.js', () => ({ CardMediaVideo: () => null }));
vi.mock('#/components/Cards/Pack/PackInfo.js', () => ({ PackInfo: () => null }));

const PACK: CardPackWithTiers = {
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
    gachaRippingPackAnimationVideoUrl: null,
    onChainPackId: '0x1',
    vendingMachineAddress: '0x2',
    tiers: [],
};

function increase() {
    return screen.getByRole('button', { name: 'Increase quantity' });
}

beforeEach(() => useGachaFlowStore.getState().reset());
afterEach(cleanup);

describe('PackRipPanel', () => {
    test.each<GachaPullPhase>(['ensuring-account', 'pulling', 'recovering', 'rip-video'])(
        'locks the quantity while the flow is %s',
        (phase) => {
            render(<PackRipPanel pack={PACK} />);
            expect(increase()).toHaveProperty('disabled', false);

            act(() => useGachaFlowStore.getState().update({ phase }));
            expect(increase()).toHaveProperty('disabled', true);

            act(() => useGachaFlowStore.getState().update({ phase: 'idle' }));
            expect(increase()).toHaveProperty('disabled', false);
        },
    );

    test('marks the pack title as the focus fallback of the rip animation', () => {
        render(<PackRipPanel pack={PACK} />);
        expect(screen.getByRole('heading', { name: 'Summer' }).hasAttribute('data-rip-focus-fallback')).toBe(true);
    });
});
