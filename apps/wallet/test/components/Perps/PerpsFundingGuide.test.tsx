/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PerpsFundingGuide } from '#/components/Perps/PerpsFundingGuide.js';

vi.mock('#/components/NavigationBar.js', () => ({ NavigationBar: () => <nav>NAV</nav> }));
vi.mock('#/assets/perps/funding-guide.svg', () => ({ default: () => <svg /> }));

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

describe('PerpsFundingGuide', () => {
    it('offers the wallet fund and the crypto-address deposit entries (#11606)', () => {
        const onFund = vi.fn();
        const onDepositViaCrypto = vi.fn();
        act(() => {
            root?.render(
                <I18nProvider i18n={i18n}>
                    <PerpsFundingGuide onBack={() => {}} onFund={onFund} onDepositViaCrypto={onDepositViaCrypto} />
                </I18nProvider>,
            );
        });

        expect(container!.textContent).toContain('Perpetuals on Hyperliquid');
        // Stocks, indices and commodities are HIP-3 perps: the copy must not suggest owning them.
        expect(container!.textContent).toContain('stocks, indices and commodities');
        expect(container!.textContent).toContain('you do not own the underlying asset');

        const cryptoButton = [...container!.querySelectorAll('button')].find((button) =>
            button.textContent?.includes('Deposit via Crypto Address'),
        );
        act(() => cryptoButton!.click());
        expect(onDepositViaCrypto).toHaveBeenCalledTimes(1);
        expect(onFund).not.toHaveBeenCalled();
    });
});
