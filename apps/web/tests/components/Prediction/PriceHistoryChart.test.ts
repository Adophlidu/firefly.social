/// @vitest-environment jsdom

import { BetsPriceTimeRange, PredictionPlatform } from '@dimensiondev/enums';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, createEvent, fireEvent, render, waitFor } from '@testing-library/react';
import { cloneElement, createElement, type ReactElement } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { PriceHistoryChart } from '#/components/Prediction/PredictionMarketsPriceLineChart/PriceHistoryChart.js';
import { getBetsMarketPriceHistory } from '#/providers/prediction/getBetsMarketPriceHistory.js';
import type { BetsMarketWithSettings } from '#/types/prediction.js';

vi.mock('#/providers/prediction/getBetsMarketPriceHistory.js', () => ({ getBetsMarketPriceHistory: vi.fn() }));
vi.mock('#/helpers/polymarket.js', () => ({ toFixedTrimmed: (value: number) => String(value) }));
vi.mock('@dimensiondev/ui/ClickableButton', () => ({ ClickableButton: 'button' }));
vi.mock('@dimensiondev/ui/Loading', () => ({ Loading: () => null }));
vi.mock('recharts', async (importOriginal) => ({
    ...(await importOriginal<typeof import('recharts')>()),
    ResponsiveContainer: ({ children }: { children: ReactElement<{ width: number; height: number }> }) =>
        cloneElement(children, { width: 800, height: 166 }),
}));

const history: Awaited<ReturnType<typeof getBetsMarketPriceHistory>> = [
    { time: 1000, old: 0.2 },
    { time: 1010, old: 0.3, recent: 0.6 },
    { time: 1100, old: 0.4, recent: 0.8 },
];
const markets: BetsMarketWithSettings[] = ['old', 'recent'].map((id) => ({
    id,
    conditionId: id,
    questionId: id,
    title: id,
    volume: '0',
    isResolved: false,
    isClosed: false,
    createTime: 0,
    outcomes: [],
    selected: true,
    color: '#00FF85',
    totalPrice: 1,
}));
const clients: QueryClient[] = [];

beforeEach(() => {
    vi.mocked(getBetsMarketPriceHistory).mockResolvedValue(history);
});

afterEach(() => {
    cleanup();
    clients.forEach((client) => client.clear());
    clients.length = 0;
    vi.resetAllMocks();
    vi.restoreAllMocks();
});

function lineCoordinates(path: Element) {
    return path
        .getAttribute('d')!
        .split(/[MLC]/)
        .filter(Boolean)
        .map((segment) => {
            const coordinates = segment.split(',').map(Number);
            return coordinates.slice(-2);
        });
}

async function renderChart() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } });
    clients.push(client);
    const content = (timeRange: BetsPriceTimeRange) =>
        createElement(QueryClientProvider, {
            client,
            children: createElement(PriceHistoryChart, {
                markets,
                platform: PredictionPlatform.Polymarket,
                timeRange,
                outcomeId: '',
            }),
        });
    const result = render(content(BetsPriceTimeRange.OneWeek));
    const getChart = () => result.container.querySelector('.recharts-wrapper')!.parentElement!;
    const getLines = () => [...result.container.querySelectorAll('.recharts-line-curve')];
    const getDomain = () => {
        const points = lineCoordinates(getLines()[0]);
        const scale = (points[2][0] - points[0][0]) / 100;
        return [1000 + (5 - points[0][0]) / scale, 1000 + (755 - points[0][0]) / scale];
    };
    const wheel = (options: WheelEventInit = {}) => {
        vi.spyOn(getChart(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 800, 166));
        const event = createEvent.wheel(getChart(), {
            clientX: 380,
            clientY: 80,
            deltaY: -100,
            bubbles: true,
            cancelable: true,
            ...options,
        });
        fireEvent(getChart(), event);
        return event;
    };
    const capturedPointers = new Set<number>();
    const pointer = (
        type: 'pointerDown' | 'pointerMove' | 'pointerUp' | 'pointerCancel' | 'lostPointerCapture',
        options: PointerEventInit = {},
    ) => {
        const chart = getChart();
        vi.spyOn(chart, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 800, 166));
        // jsdom does not implement pointer capture; browser tests cover event routing outside the plot.
        chart.setPointerCapture = (id) => {
            capturedPointers.add(id);
        };
        chart.hasPointerCapture = (id) => capturedPointers.has(id);
        chart.releasePointerCapture = (id) => {
            capturedPointers.delete(id);
        };
        const event = createEvent[type](chart, {
            clientX: 380,
            clientY: 80,
            pointerId: 1,
            pointerType: 'mouse',
            button: 0,
            buttons: 1,
            bubbles: true,
            cancelable: true,
            ...options,
        });
        fireEvent(chart, event);
        return event;
    };
    await waitFor(() => expect(result.container.querySelector('.recharts-wrapper')).not.toBeNull());
    return { ...result, content, getChart, getLines, getDomain, wheel, pointer };
}

it('plots elapsed time proportionally and keeps newer markets at their actual start', async () => {
    const { getLines } = await renderChart();
    const paths = getLines();
    expect(paths).toHaveLength(2);
    const old = lineCoordinates(paths[0]);
    const recent = lineCoordinates(paths[1]);

    expect(old).toHaveLength(3);
    expect((old[1][0] - old[0][0]) / (old[2][0] - old[0][0])).toBeCloseTo(0.1, 2);
    expect(recent[0][0]).toBeCloseTo(old[1][0], 2);
    expect(recent.at(-1)![0]).toBeCloseTo(old.at(-1)![0], 2);
});

it('zooms around the hovered date without changing prices or requesting more history', async () => {
    const { getLines, getDomain, wheel } = await renderChart();
    const before = lineCoordinates(getLines()[0]);
    expect(wheel({ clientX: 80 }).defaultPrevented).toBe(true);

    const after = lineCoordinates(getLines()[0]);
    expect(after[1][0]).toBeCloseTo(before[1][0], 2);
    expect(after[2][0] - after[0][0]).toBeGreaterThan(before[2][0] - before[0][0]);
    expect(after.map((point) => point[1])).toEqual(before.map((point) => point[1]));
    expect(getDomain()[0]).toBeGreaterThanOrEqual(1000);
    expect(getDomain()[1]).toBeLessThan(1100);
    expect(getLines()[0].closest('[clip-path]')).not.toBeNull();
    expect(getBetsMarketPriceHistory).toHaveBeenCalledTimes(1);
});

it('limits zooming to the loaded interval and restores it when zooming out', async () => {
    const { getDomain, wheel } = await renderChart();
    expect(wheel({ deltaY: 100 }).defaultPrevented).toBe(true);
    wheel({ deltaY: -100000 });
    const zoomed = getDomain();
    expect(zoomed[1] - zoomed[0]).toBeCloseTo(1, 3);
    expect(wheel({ deltaY: -100000 }).defaultPrevented).toBe(true);

    wheel({ clientX: 750, deltaY: 100000 });
    expect(getDomain()[0]).toBeCloseTo(1000, 3);
    expect(getDomain()[1]).toBeCloseTo(1100, 3);
    expect(getBetsMarketPriceHistory).toHaveBeenCalledTimes(1);
});

it.each([{ ctrlKey: true }, { metaKey: true }, { clientX: 780 }, { clientY: 0 }])(
    'preserves browser scrolling and zoom gestures outside chart zoom: %j',
    async (options) => {
        const { getDomain, wheel } = await renderChart();
        expect(wheel(options).defaultPrevented).toBe(false);
        expect(getDomain()).toEqual([1000, 1100]);
    },
);

it.each([
    { deltaY: -16, deltaMode: 0 },
    { deltaY: -1, deltaMode: 1 },
    { deltaY: -16 / 166, deltaMode: 2 },
])('normalizes wheel delta units: %j', async (options) => {
    const { getDomain, wheel } = await renderChart();
    wheel(options);
    const domain = getDomain();
    expect(domain[1] - domain[0]).toBeCloseTo(100 * Math.exp(-16 * 0.002), 2);
});

it('resets zoom when switching periods, including returning to a cached period', async () => {
    const { getDomain, wheel, rerender, content } = await renderChart();
    wheel();
    expect(getDomain()[1] - getDomain()[0]).toBeLessThan(100);

    rerender(content(BetsPriceTimeRange.All));
    await waitFor(() => expect(getBetsMarketPriceHistory).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(getDomain()).toEqual([1000, 1100]));
    wheel();
    rerender(content(BetsPriceTimeRange.OneWeek));
    expect(getDomain()).toEqual([1000, 1100]);
    expect(getBetsMarketPriceHistory).toHaveBeenCalledTimes(2);
});

it('keeps horizontal wheel input inside the plot without changing the time interval', async () => {
    const { getDomain, wheel } = await renderChart();
    expect(wheel({ deltaY: 0, deltaX: 100 }).defaultPrevented).toBe(true);
    expect(getDomain()).toEqual([1000, 1100]);
});

it('leaves a one-point history unchanged while containing wheel input', async () => {
    vi.mocked(getBetsMarketPriceHistory).mockResolvedValue([{ time: 1000, old: 0.2, recent: 0.8 }]);
    const { wheel } = await renderChart();
    expect(wheel().defaultPrevented).toBe(true);
    expect(getBetsMarketPriceHistory).toHaveBeenCalledTimes(1);
});

it('pans a zoomed interval without changing its span, prices, or history requests', async () => {
    const { getChart, getDomain, getLines, wheel, pointer } = await renderChart();
    wheel({ deltaY: -500 });
    const before = getDomain();
    const prices = lineCoordinates(getLines()[0]).map((point) => point[1]);
    expect(getChart().style.cursor).toBe('grab');
    expect(pointer('pointerDown').defaultPrevented).toBe(true);
    expect(getChart().style.cursor).toBe('grabbing');
    expect(getChart().hasPointerCapture(1)).toBe(true);

    pointer('pointerMove', { clientX: 455 });
    const after = getDomain();
    const span = before[1] - before[0];
    expect(after[0]).toBeCloseTo(before[0] - span * 0.1, 3);
    expect(after[1] - after[0]).toBeCloseTo(span, 3);
    expect(lineCoordinates(getLines()[0]).map((point) => point[1])).toEqual(prices);
    pointer('pointerUp');
    expect(getChart().style.cursor).toBe('grab');
    expect(getChart().hasPointerCapture(1)).toBe(false);
    expect(getBetsMarketPriceHistory).toHaveBeenCalledTimes(1);
});

it('bounds dragging to both ends of the loaded period, including moves outside the plot', async () => {
    const { getDomain, wheel, pointer } = await renderChart();
    wheel({ deltaY: -500 });
    const span = getDomain()[1] - getDomain()[0];
    pointer('pointerDown');
    pointer('pointerMove', { clientX: 2000, clientY: -50 });
    expect(getDomain()[0]).toBeCloseTo(1000, 3);
    expect(getDomain()[1] - getDomain()[0]).toBeCloseTo(span, 3);
    pointer('pointerMove', { clientX: -2000 });
    expect(getDomain()[1]).toBeCloseTo(1100, 3);
    expect(getDomain()[1] - getDomain()[0]).toBeCloseTo(span, 3);
});

it.each(['pointerUp', 'pointerCancel', 'lostPointerCapture', 'blur', 'buttonsReleased'] as const)(
    'ends dragging on %s and accepts the next drag',
    async (end) => {
        const { getChart, getDomain, wheel, pointer } = await renderChart();
        wheel({ deltaY: -500 });
        pointer('pointerDown');
        pointer('pointerMove', { clientX: 455 });
        const panned = getDomain();
        if (end === 'blur') fireEvent(window, new Event('blur'));
        else if (end === 'buttonsReleased') pointer('pointerMove', { buttons: 0 });
        else pointer(end);
        expect(getChart().hasPointerCapture(1)).toBe(false);
        expect(getChart().style.cursor).toBe('grab');
        pointer('pointerMove', { clientX: 500 });
        expect(getDomain()).toEqual(panned);
        pointer('pointerDown');
        pointer('pointerMove', { clientX: 455 });
        expect(getDomain()[0]).toBeLessThan(panned[0]);
    },
);

it.each([{ button: 2 }, { pointerType: 'touch' }, { clientX: 780 }, { clientY: 0 }])(
    'does not start dragging for %j',
    async (options) => {
        const { getDomain, wheel, pointer } = await renderChart();
        wheel();
        const before = getDomain();
        expect(pointer('pointerDown', options).defaultPrevented).toBe(false);
        pointer('pointerMove', { clientX: 500 });
        expect(getDomain()).toEqual(before);
    },
);

it('does not pan the full period or let another pointer or wheel alter an active drag', async () => {
    const { getDomain, wheel, pointer } = await renderChart();
    expect(pointer('pointerDown').defaultPrevented).toBe(false);
    pointer('pointerMove', { clientX: 500 });
    expect(getDomain()).toEqual([1000, 1100]);
    wheel();
    const zoomed = getDomain();
    pointer('pointerDown');
    pointer('pointerMove', { pointerId: 2, clientX: 500 });
    pointer('pointerUp', { pointerId: 2 });
    expect(wheel().defaultPrevented).toBe(true);
    expect(getDomain()).toEqual(zoomed);
    pointer('pointerMove', { clientX: 400 });
    expect(getDomain()[0]).toBeLessThan(zoomed[0]);
});

it('cancels an active drag and resets the viewport when changing periods', async () => {
    const { getChart, getDomain, wheel, pointer, rerender, content } = await renderChart();
    wheel();
    pointer('pointerDown');
    pointer('pointerMove', { clientX: 400 });
    const oldChart = getChart();
    rerender(content(BetsPriceTimeRange.All));
    await waitFor(() => expect(getBetsMarketPriceHistory).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(getDomain()).toEqual([1000, 1100]));
    expect(oldChart.hasPointerCapture(1)).toBe(false);
    pointer('pointerMove', { clientX: 500 });
    expect(getDomain()).toEqual([1000, 1100]);
});
