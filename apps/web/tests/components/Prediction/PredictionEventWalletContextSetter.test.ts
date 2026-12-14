/// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const openFireflyWalletWhenReady = vi.hoisted(() => vi.fn(async (_path: string) => true));

vi.mock('#/hooks/useOpenFireflyWalletWhenReady.js', () => ({
    useOpenFireflyWalletWhenReady: () => openFireflyWalletWhenReady,
}));

import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { PredictionEventWalletContextSetter } from '#/components/Prediction/PredictionEventWalletContextSetter.js';
import {
    markWalletOpenedByPredictionDetail,
    takeWalletOpenedByPredictionDetail,
} from '#/helpers/predictionEventWalletPanel.js';
import { resetDockStoreForTest, useDockStore } from '#/store/useDockStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';
import type { BetsEventDataForUI } from '#/types/prediction.js';

function createEvent(slug: string, price = '0.62'): BetsEventDataForUI {
    return {
        id: slug,
        slug,
        title: `Event ${slug}`,
        closed: false,
        archived: false,
        status: 'active',
        markets: [
            {
                id: `${slug}-m1`,
                slug: `${slug}-market`,
                conditionId: `0x${slug}`,
                isResolved: false,
                isClosed: false,
                active: true,
                outcomes: [
                    { name: 'Yes', price },
                    { name: 'No', price: '0.38' },
                ],
            },
        ],
    } as unknown as BetsEventDataForUI;
}

function mockMatchMedia(matches: boolean) {
    Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: vi.fn(() => ({
            matches,
            media: '',
            onchange: null,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            addListener: vi.fn(),
            removeListener: vi.fn(),
            dispatchEvent: vi.fn(),
        })),
    });
}

describe('PredictionEventWalletContextSetter', () => {
    beforeEach(() => {
        openFireflyWalletWhenReady.mockClear();
        resetDockStoreForTest();
        useGlobalState.getState().updateFireflyWalletIsOpen(false);
        markWalletOpenedByPredictionDetail(false);
        mockMatchMedia(true);
    });

    afterEach(() => {
        cleanup();
        resetDockStoreForTest();
        useGlobalState.getState().updateFireflyWalletIsOpen(false);
        markWalletOpenedByPredictionDetail(false);
    });

    test('auto-opens Firefly Wallet to the market trade page once per event on >= 1280px when wallet is available', () => {
        useDockStore.getState().setSlotAvailable('wallet', true);
        const eventA = createEvent('eth-10k', '0.62');

        const { rerender } = render(
            createElement(
                PredictionContext.Provider,
                { value: { event: eventA } as never },
                createElement(PredictionEventWalletContextSetter),
            ),
        );

        expect(openFireflyWalletWhenReady).toHaveBeenCalledTimes(1);
        expect(openFireflyWalletWhenReady.mock.calls[0]?.[0]).toContain('eth-10k-market');
        expect(takeWalletOpenedByPredictionDetail()).toBe(true);

        // Live price updates on the same event must not re-trigger auto-open.
        rerender(
            createElement(
                PredictionContext.Provider,
                { value: { event: createEvent('eth-10k', '0.68') } as never },
                createElement(PredictionEventWalletContextSetter),
            ),
        );
        expect(openFireflyWalletWhenReady).toHaveBeenCalledTimes(1);
    });

    test('does not auto-open below 1280px or when wallet is unavailable', () => {
        mockMatchMedia(false);
        useDockStore.getState().setSlotAvailable('wallet', true);

        render(
            createElement(
                PredictionContext.Provider,
                { value: { event: createEvent('eth-10k') } as never },
                createElement(PredictionEventWalletContextSetter),
            ),
        );
        expect(openFireflyWalletWhenReady).not.toHaveBeenCalled();

        cleanup();
        mockMatchMedia(true);
        useDockStore.getState().setSlotAvailable('wallet', false);

        render(
            createElement(
                PredictionContext.Provider,
                { value: { event: createEvent('eth-10k') } as never },
                createElement(PredictionEventWalletContextSetter),
            ),
        );
        expect(openFireflyWalletWhenReady).not.toHaveBeenCalled();
    });
});
