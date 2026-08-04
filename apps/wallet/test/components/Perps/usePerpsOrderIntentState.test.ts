/// @vitest-environment jsdom

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { usePerpsOrderIntentState } from '@/components/Perps/usePerpsOrderIntentState.js';

interface HarnessProps {
    direction: 'buy' | 'sell';
    initialLimitPrice: string;
    orderType: 'market' | 'limit';
    requestId: string;
}

let currentState: ReturnType<typeof usePerpsOrderIntentState> | undefined;
let root: Root;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function Harness(props: HarnessProps) {
    currentState = usePerpsOrderIntentState(props);
    return null;
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    root = createRoot(document.createElement('div'));
});

afterEach(() => {
    act(() => root.unmount());
    currentState = undefined;
});

describe('Perpetuals order intent state', () => {
    it('reapplies a repeated limit-price request after the user switches to market', () => {
        const initialProps = {
            direction: 'buy' as const,
            initialLimitPrice: '65123.5',
            orderType: 'limit' as const,
            requestId: 'request-1',
        };
        act(() => root.render(createElement(Harness, initialProps)));

        act(() => currentState?.setOrderType('market'));
        expect(currentState?.orderType).toBe('market');

        act(() => root.render(createElement(Harness, { ...initialProps, requestId: 'request-2' })));

        expect(currentState?.direction).toBe('buy');
        expect(currentState?.orderType).toBe('limit');
        expect(currentState?.limitPrice).toBe('65123.5');
    });

    it('reapplies the order type when a different order-book price is selected', () => {
        const initialProps = {
            direction: 'sell' as const,
            initialLimitPrice: '65120.0',
            orderType: 'limit' as const,
            requestId: 'request-1',
        };
        act(() => root.render(createElement(Harness, initialProps)));

        act(() => currentState?.setOrderType('market'));
        act(() =>
            root.render(
                createElement(Harness, {
                    ...initialProps,
                    initialLimitPrice: '65119.5',
                    requestId: 'request-2',
                }),
            ),
        );

        expect(currentState?.direction).toBe('sell');
        expect(currentState?.orderType).toBe('limit');
        expect(currentState?.limitPrice).toBe('65119.5');
    });
});
