/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PortfolioChart } from '#/components/FireflyWallet/PortfolioChart.js';

const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

const state = vi.hoisted(() => ({
    chartCalls: [] as string[],
    emptyRanges: [] as string[],
}));

vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({
        getWalletPortfolioSummary: async () => ({
            is_stale: false,
            total_assets: {
                usd_value: '10',
                pnl_24h: '-0.5',
                pnl_24h_percent: '-5',
                trend_1d: [
                    { timestamp: 1, value: '1' },
                    { timestamp: 2, value: '2' },
                    { timestamp: 3, value: '3' },
                ],
            },
            tokens: { usd_value: '0', pnl_24h: '0', pnl_24h_percent: '0', trend_1d: [] },
            predictions: { usd_value: '0', pnl_24h: '0', pnl_24h_percent: '0', trend_1d: [] },
            perps: { usd_value: '0', pnl_24h: '0', pnl_24h_percent: '0', trend_1d: [] },
        }),
        getWalletPortfolioChart: async (_address: string, accountType: string, range: string) => {
            state.chartCalls.push(`${accountType}:${range}`);
            if (state.emptyRanges.includes(range)) {
                return {
                    account_type: accountType,
                    range,
                    start_timestamp: 0,
                    end_timestamp: 1,
                    pnl_amount: '0',
                    pnl_percent: '0',
                    is_stale: false,
                    points: [],
                };
            }
            // Distinct shape per range so the rendered path differs.
            const series =
                range === '1D'
                    ? [1, 2, 3]
                    : range === '1W'
                      ? [3, 1, 2]
                      : range === '1M'
                        ? [2, 3, 1]
                        : range === '1Y'
                          ? [1, 3, 2]
                          : [2, 1, 3];
            return {
                account_type: accountType,
                range,
                start_timestamp: 0,
                end_timestamp: 1,
                pnl_amount: '-0.5',
                pnl_percent: '-5',
                is_stale: false,
                points: series.map((value, i) => ({ timestamp: i, value: String(value) })),
            };
        },
    }),
}));

const ADDRESS = '0xAbCdEf0123456789012345678901234567890123';

let container: HTMLDivElement;
let root: Root;

async function renderChart() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    act(() => {
        root.render(
            createElement(
                QueryClientProvider,
                { client },
                createElement(PortfolioChart, { address: ADDRESS, accountType: 'total', variant: 'expanded' }),
            ),
        );
    });
    await waitFor(() => chartPath() !== '');
}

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

function chartPath() {
    const paths = container.querySelectorAll('svg path[fill="none"]');
    return paths[paths.length - 1]?.getAttribute('d') ?? '';
}

function clickPill(label: string) {
    const pill = [...container.querySelectorAll('button')].find((b) => b.textContent === label);
    expect(pill, `pill ${label} should exist`).toBeTruthy();
    act(() => {
        pill!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
}

describe('PortfolioChart expanded range switching', () => {
    beforeEach(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
        i18n.activate('en');
        state.chartCalls.length = 0;
        state.emptyRanges.length = 0;
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
    });

    it('fetches 1D on mount and refetches when a range pill is clicked', async () => {
        await renderChart();
        // initial mount: summary + 1D chart
        expect(state.chartCalls).toEqual(['total:1D']);

        const path1D = chartPath();
        expect(path1D).not.toBe('');

        clickPill('1W');
        await waitFor(() => state.chartCalls.includes('total:1W'));
        await waitFor(() => chartPath() !== path1D);
        const path1W = chartPath();
        expect(path1W).not.toBe(path1D);

        clickPill('1Y');
        await waitFor(() => state.chartCalls.includes('total:1Y'));
        await waitFor(() => chartPath() !== path1W);
        expect(chartPath()).not.toBe(path1W);

        clickPill('ALL');
        await waitFor(() => state.chartCalls.includes('total:ALL'));
    });

    it('highlights the active pill', async () => {
        await renderChart();
        clickPill('1M');
        await waitFor(() => state.chartCalls.includes('total:1M'));
        const active = container.querySelector('button.bg-ui-v2-surface-neutral');
        expect(active?.textContent).toBe('1M');
    });

    it('keeps the range pills and collapse button when a range has no points', async () => {
        state.emptyRanges.push('ALL');
        await renderChart();
        clickPill('ALL');
        await waitFor(() => state.chartCalls.includes('total:ALL'));
        await waitFor(() => chartPath() === '');
        expect(chartPath()).toBe('');
        expect(container.querySelector('button[aria-label="Collapse chart"]')).toBeTruthy();
        clickPill('1D');
        await waitFor(() => chartPath() !== '');
        expect(chartPath()).not.toBe('');
    });
});
