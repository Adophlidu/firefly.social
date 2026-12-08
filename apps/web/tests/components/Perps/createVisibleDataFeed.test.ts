/// @vitest-environment jsdom

import type { Candle, IDataFeed } from '@dimensiondev/kline-core';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createVisibleDataFeed } from '#/components/Perps/createVisibleDataFeed.js';

const bar = (time: number, close: number): Candle => ({ time, open: 1, high: 9, low: 1, close, volume: 1 });

function setup() {
    let emit: (bar: Candle) => void = () => {};
    const unsubscribe = vi.fn();
    const feed: IDataFeed = {
        getBars: vi.fn().mockResolvedValue([]),
        subscribeBars: (_symbol, _interval, onBar) => {
            emit = onBar;
            return unsubscribe;
        },
    };
    const onBar = vi.fn();
    const stop = createVisibleDataFeed(feed).subscribeBars('BTC', '1m', onBar);
    return { emit: (value: Candle) => emit(value), onBar, stop, unsubscribe };
}

function setHidden(value: boolean) {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(value);
    document.dispatchEvent(new Event('visibilitychange'));
}

describe('createVisibleDataFeed', () => {
    afterEach(() => vi.restoreAllMocks());

    it('catches up every bar that closed while the page was hidden, once each and in order', () => {
        const { emit, onBar } = setup();
        emit(bar(1, 2));
        setHidden(true);
        [bar(1, 3), bar(1, 4), bar(2, 5), bar(3, 6), bar(3, 7)].forEach((value) => emit(value));
        expect(onBar.mock.calls).toEqual([[bar(1, 2)]]);

        setHidden(false);
        expect(onBar.mock.calls.slice(1)).toEqual([[bar(1, 4)], [bar(2, 5)], [bar(3, 7)]]);

        emit(bar(3, 8));
        expect(onBar).toHaveBeenLastCalledWith(bar(3, 8));
    });

    it('lets the first bar through on a page opened in the background', () => {
        setHidden(true);
        const { emit, onBar } = setup();
        emit(bar(1, 2));
        emit(bar(1, 3));
        expect(onBar.mock.calls).toEqual([[bar(1, 2)]]);
    });

    it('delivers nothing after unsubscribing', () => {
        const { emit, onBar, stop, unsubscribe } = setup();
        emit(bar(1, 2));
        setHidden(true);
        emit(bar(1, 3));
        stop();
        setHidden(false);
        expect(unsubscribe).toHaveBeenCalledOnce();
        expect(onBar).toHaveBeenCalledOnce();
    });
});
