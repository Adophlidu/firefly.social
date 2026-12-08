/// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('#/components/ChainIcon.js', () => ({ ChainIcon: () => null }));
vi.mock('#/components/ThemedQRCode.js', () => ({ ThemedQRCode: () => <div data-testid="qr" /> }));

import { DepositQrPanel } from '#/components/Deposit/DepositQrPanel.js';

const CHAINS = [
    { chainId: 1, chainName: 'Ethereum' },
    { chainId: 137, chainName: 'Polygon' },
];

const TOKENS = [
    { address: '0xusdc', symbol: 'USDC' },
    { address: '0xusdt', symbol: 'USDT' },
];

let root: Root | null = null;
let container: HTMLElement | null = null;

beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});

afterEach(() => {
    act(() => root?.unmount());
    container?.remove();
});

function findButton(label: string) {
    return [...container!.querySelectorAll('button')].find((button) => button.textContent?.includes(label));
}

describe('DepositQrPanel', () => {
    it('notifies onMenuOpenChange when the chain menu opens, closes on selection, and closes on outside click', () => {
        const onChangeChain = vi.fn();
        const onMenuOpenChange = vi.fn();

        act(() => {
            root?.render(
                <DepositQrPanel
                    chains={CHAINS}
                    selectedChainId={1}
                    onChangeChain={onChangeChain}
                    address="0x1234"
                    onMenuOpenChange={onMenuOpenChange}
                />,
            );
        });

        expect(onMenuOpenChange).not.toHaveBeenCalled();

        act(() => findButton('Ethereum')!.click());
        expect(onMenuOpenChange).toHaveBeenLastCalledWith(true);

        const menu = findButton('Polygon')!.parentElement!;
        expect(menu.className).toContain('overscroll-contain');

        act(() => findButton('Polygon')!.click());
        expect(onChangeChain).toHaveBeenCalledWith(137);
        expect(onMenuOpenChange).toHaveBeenLastCalledWith(false);

        act(() => findButton('Ethereum')!.click());
        expect(onMenuOpenChange).toHaveBeenLastCalledWith(true);

        act(() => {
            document.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        });
        expect(onMenuOpenChange).toHaveBeenLastCalledWith(false);
    });

    it('keeps the menu locked when switching directly between chain and token menus and unlocks on unmount', () => {
        const onMenuOpenChange = vi.fn();

        act(() => {
            root?.render(
                <DepositQrPanel
                    chains={CHAINS}
                    selectedChainId={1}
                    onChangeChain={vi.fn()}
                    tokens={TOKENS}
                    selectedTokenAddress="0xusdc"
                    onChangeToken={vi.fn()}
                    address="0x1234"
                    onMenuOpenChange={onMenuOpenChange}
                />,
            );
        });

        act(() => findButton('Ethereum')!.click());
        expect(onMenuOpenChange).toHaveBeenCalledTimes(1);
        expect(onMenuOpenChange).toHaveBeenLastCalledWith(true);

        act(() => findButton('USDC')!.click());
        expect(onMenuOpenChange).toHaveBeenCalledTimes(1);

        act(() => root?.unmount());
        expect(onMenuOpenChange).toHaveBeenCalledTimes(2);
        expect(onMenuOpenChange).toHaveBeenLastCalledWith(false);
    });
});
