// @vitest-environment jsdom

import { NetworkType } from '@dimensiondev/enums';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { captureChainFilterTabEvent } = vi.hoisted(() => ({ captureChainFilterTabEvent: vi.fn() }));

vi.mock('@dimensiondev/assets/evm-chains.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/ui/ChainIcon', () => ({ ChainIcon: () => null }));
vi.mock('#/providers/telemetry/captureFilterTabEvent.js', () => ({ captureChainFilterTabEvent }));
vi.mock('#/store/useTransactionsStore.js', () => ({ chainsList: [] }));

import { ChainFilterSection } from '#/components/ChainFilterSection.js';

const validChains = [
    { id: 1, name: 'Ethereum', networkType: NetworkType.Ethereum },
    { id: 8453, name: 'Base', networkType: NetworkType.Ethereum },
];

function setup(props: { selectedChainId: number | null; disableChainChange?: boolean }) {
    const onChainChange = vi.fn();
    render(createElement(ChainFilterSection, { validChains, onChainChange, pageSource: 'home', ...props }));
    return { onChainChange };
}

describe('ChainFilterSection', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        cleanup();
    });

    test('starts collapsed, showing only the selected chain', () => {
        setup({ selectedChainId: 8453 });

        const summary = screen.getByRole('button', { name: 'Base' });
        expect(summary.getAttribute('aria-expanded')).toBe('false');
        expect(screen.queryByRole('button', { name: 'Ethereum' })).toBeNull();
    });

    test('expands on click and collapses again', () => {
        setup({ selectedChainId: null });
        const summary = screen.getByRole('button', { expanded: false });

        fireEvent.click(summary);
        expect(summary.getAttribute('aria-expanded')).toBe('true');
        expect(screen.getAllByRole('button', { pressed: false }).map((x) => x.textContent)).toEqual([
            'Ethereum',
            'Base',
        ]);
        expect(screen.getByRole('button', { pressed: true }).textContent).toBe('All Chains');

        fireEvent.click(summary);
        expect(screen.queryByRole('button', { name: 'Ethereum' })).toBeNull();
    });

    test('picking a chain reports it and collapses the list', () => {
        const { onChainChange } = setup({ selectedChainId: null });

        fireEvent.click(screen.getByRole('button', { expanded: false }));
        fireEvent.click(screen.getByRole('button', { name: 'Base' }));

        expect(onChainChange).toHaveBeenCalledExactlyOnceWith(8453);
        expect(captureChainFilterTabEvent).toHaveBeenCalledExactlyOnceWith('home', '8453', 'Base');
        expect(screen.queryByRole('button', { name: 'Ethereum' })).toBeNull();
    });

    test('picking the selected chain only collapses the list', () => {
        const { onChainChange } = setup({ selectedChainId: 1 });

        fireEvent.click(screen.getByRole('button', { expanded: false }));
        fireEvent.click(screen.getByRole('button', { pressed: true }));

        expect(onChainChange).not.toHaveBeenCalled();
        expect(captureChainFilterTabEvent).not.toHaveBeenCalled();
        expect(screen.queryByRole('button', { name: 'Base' })).toBeNull();
    });

    test('a locked filter shows the forced chain and cannot be opened', () => {
        setup({ selectedChainId: 1, disableChainChange: true });
        const summary = screen.getByRole('button', { name: 'Ethereum' });

        expect(summary.hasAttribute('disabled')).toBe(true);
        fireEvent.click(summary);
        expect(screen.queryByRole('button', { name: 'Base' })).toBeNull();
    });
});
