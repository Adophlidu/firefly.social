/// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TierTabs } from '#/components/Cards/Pack/TierTabs.js';
import type { CardPackTier } from '@dimensiondev/renaiss/types';

afterEach(cleanup);

const TIERS: CardPackTier[] = [
    { tier: 0, name: 'C', chance: 81, minBuybackBaseValueInUsd: '2000', maxBuybackBaseValueInUsd: '2500' },
    {
        tier: 3,
        name: 'S',
        chance: 'UNDER-1-PERCENT',
        minBuybackBaseValueInUsd: '25000',
        maxBuybackBaseValueInUsd: '130000',
    },
    { tier: 1, name: 'B', chance: 15, minBuybackBaseValueInUsd: null, maxBuybackBaseValueInUsd: null },
    { tier: 2, name: 'A', chance: 3 },
];

function renderTabs(selected: string | null = 'S', onSelect = vi.fn()) {
    render(<TierTabs tiers={TIERS} selected={selected} onSelect={onSelect} />);
    return { onSelect, tabs: screen.getAllByRole('tab') };
}

describe('TierTabs', () => {
    it('orders tiers rarest first', () => {
        const { tabs } = renderTabs();
        expect(tabs.map((tab) => tab.textContent?.match(/Tier \w/)?.[0])).toEqual([
            'Tier S',
            'Tier A',
            'Tier B',
            'Tier C',
        ]);
    });

    it('shows the BBBV range and the chance, and hides the range when unknown', () => {
        const { tabs } = renderTabs();
        expect(tabs[0].textContent).toContain('$250 – $1,300');
        expect(tabs[0].textContent).toContain('<1%');
        expect(tabs[2].textContent).toBe('Tier B15%');
    });

    it('marks only the selected tab and makes it the single tab stop', () => {
        const { tabs } = renderTabs('B');
        expect(tabs.map((tab) => tab.getAttribute('aria-selected'))).toEqual(['false', 'false', 'true', 'false']);
        expect(tabs.map((tab) => tab.tabIndex)).toEqual([-1, -1, 0, -1]);
    });

    it('selects a tier on click', () => {
        const { tabs, onSelect } = renderTabs();
        fireEvent.click(tabs[3]);
        expect(onSelect).toHaveBeenCalledWith('C');
    });

    it('moves the selection with the arrow, Home and End keys, wrapping around', () => {
        const { tabs, onSelect } = renderTabs('S');
        fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
        expect(onSelect).toHaveBeenLastCalledWith('A');
        expect(document.activeElement).toBe(tabs[1]);

        fireEvent.keyDown(tabs[0], { key: 'ArrowLeft' });
        expect(onSelect).toHaveBeenLastCalledWith('C');

        fireEvent.keyDown(tabs[0], { key: 'End' });
        expect(onSelect).toHaveBeenLastCalledWith('C');

        fireEvent.keyDown(tabs[0], { key: 'Home' });
        expect(onSelect).toHaveBeenLastCalledWith('S');
    });

    it('ignores other keys', () => {
        const { tabs, onSelect } = renderTabs();
        fireEvent.keyDown(tabs[0], { key: 'a' });
        expect(onSelect).not.toHaveBeenCalled();
    });
});
