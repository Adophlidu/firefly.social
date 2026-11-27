/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FundingGate } from '#/components/Deposit/FundingGate.js';

i18n.load('en', {});
i18n.activate('en');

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

function renderGate(props: { onFund: () => void; onCrypto?: () => void }) {
    act(() => {
        root?.render(
            <I18nProvider i18n={i18n}>
                <FundingGate
                    navigation={<nav>NAV</nav>}
                    icon={<span>ICON</span>}
                    title="Perpetuals on Hyperliquid"
                    description="Add USDC to your perps wallet."
                    primary={{ label: 'Fund via Firefly Wallet', onClick: props.onFund }}
                    secondary={
                        props.onCrypto ? { label: 'Deposit via Crypto Address', onClick: props.onCrypto } : undefined
                    }
                />
            </I18nProvider>,
        );
    });
}

describe('FundingGate', () => {
    it('renders both actions in order and fires the crypto callback (#11606)', () => {
        const onFund = vi.fn();
        const onCrypto = vi.fn();
        renderGate({ onFund, onCrypto });

        const labels = [...container!.querySelectorAll('button')].map((button) => button.textContent ?? '');
        const fundIndex = labels.findIndex((label) => label.includes('Fund via Firefly Wallet'));
        const cryptoIndex = labels.findIndex((label) => label.includes('Deposit via Crypto Address'));
        expect(fundIndex).toBeGreaterThanOrEqual(0);
        expect(fundIndex).toBeLessThan(cryptoIndex);

        const cryptoButton = [...container!.querySelectorAll('button')].find((button) =>
            button.textContent?.includes('Deposit via Crypto Address'),
        );
        act(() => cryptoButton!.click());
        expect(onCrypto).toHaveBeenCalledTimes(1);
        expect(onFund).not.toHaveBeenCalled();
    });

    it('omits the secondary button when no crypto flow is offered', () => {
        renderGate({ onFund: () => {} });

        expect(container!.textContent).not.toContain('Deposit via Crypto Address');
    });
});
