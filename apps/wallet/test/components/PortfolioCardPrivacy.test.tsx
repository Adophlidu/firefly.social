/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PortfolioCard } from '#/components/FireflyWallet/PortfolioCard.js';

const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({
        getWalletPortfolioSummary: async () => ({
            is_stale: false,
            total_assets: { usd_value: '10', pnl_24h: '0', pnl_24h_percent: '0', trend_1d: [] },
            tokens: {
                usd_value: '10',
                pnl_24h: '-0.5',
                pnl_24h_percent: '-5',
                trend_1d: [
                    { timestamp: 1, value: '1' },
                    { timestamp: 2, value: '2' },
                    { timestamp: 3, value: '3' },
                ],
            },
            predictions: { usd_value: '0', pnl_24h: '0', pnl_24h_percent: '0', trend_1d: [] },
            perps: { usd_value: '0', pnl_24h: '0', pnl_24h_percent: '0', trend_1d: [] },
        }),
    }),
}));

const ADDRESS = '0xAbCdEf0123456789012345678901234567890123';

let container: HTMLDivElement;
let root: Root;

/** Poll until the condition holds; queries resolve on their own scheduling under a loaded suite. */
async function waitFor(condition: () => boolean, timeoutMs = 1000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        if (condition()) return;
        await act(async () => {
            await new Promise((r) => setTimeout(r, 10));
        });
    }
}

describe('PortfolioCard privacy mask (FW-8252)', () => {
    beforeEach(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
        i18n.activate('en');
        // The card scales the headline amount with a ResizeObserver jsdom lacks.
        globalThis.ResizeObserver = class {
            observe() {}
            unobserve() {}
            disconnect() {}
        } as unknown as typeof ResizeObserver;
        localStorage.setItem('firefly-wallet-privacy-masked', 'true');
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        localStorage.removeItem('firefly-wallet-privacy-masked');
    });

    it('keeps the sparkline mounted while amounts render masked', async () => {
        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        act(() => {
            root.render(
                createElement(
                    I18nProvider,
                    { i18n },
                    createElement(
                        QueryClientProvider,
                        { client },
                        createElement(PortfolioCard, { value: '1234.5', accountType: 'tokens', address: ADDRESS }),
                    ),
                ),
            );
        });

        // The privacy mask hides the amount...
        expect(container.textContent).toContain('****');
        // ...but the sparkline (the chart's expand button) stays mounted (FW-8252).
        await waitFor(() => container.querySelector('button[aria-label="Expand chart"]') !== null);
        expect(container.querySelector('button[aria-label="Expand chart"]')).toBeTruthy();
    });
});
