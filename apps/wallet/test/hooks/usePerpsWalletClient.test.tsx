/// @vitest-environment jsdom

import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePerpsWalletClient } from '#/hooks/perps/usePerpsWalletClient.js';

const mocks = vi.hoisted(() => ({
    connections: [] as Array<{ connector: { id: string }; chainId: number }>,
    useWalletClient: vi.fn((_parameters: unknown) => ({ data: undefined, error: null as Error | null })),
    loggerError: vi.fn(),
}));

vi.mock('wagmi', () => ({
    useConnections: () => mocks.connections,
    useWalletClient: mocks.useWalletClient,
}));
vi.mock('#/lib/Logger.js', () => ({ logger: { error: mocks.loggerError } }));

const privyConnector = { id: PRIVY_CONNECTOR_ID };
const externalConnector = { id: 'io.metamask' };

function Probe() {
    usePerpsWalletClient();
    return null;
}

describe('usePerpsWalletClient', () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeAll(() => {
        (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    });
    afterAll(() => {
        delete (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
    });
    beforeEach(() => {
        mocks.connections = [];
        mocks.useWalletClient.mockClear();
        mocks.loggerError.mockClear();
        container = document.createElement('div');
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
    });

    function render() {
        act(() => root.render(createElement(Probe)));
        return mocks.useWalletClient.mock.lastCall?.[0];
    }

    it("asks for the Privy client on the Privy connection's chain while an external wallet on another chain is active", () => {
        mocks.connections = [
            { connector: externalConnector, chainId: 8453 },
            { connector: privyConnector, chainId: 1 },
        ];

        expect(render()).toEqual({
            connector: privyConnector,
            chainId: 1,
            query: { enabled: true },
        });
    });

    it('waits until the Privy wallet is connected', () => {
        mocks.connections = [{ connector: externalConnector, chainId: 8453 }];

        expect(render()).toEqual({ connector: undefined, chainId: undefined, query: { enabled: false } });
    });

    it('logs a wallet client error', () => {
        const error = new Error('boom');
        mocks.connections = [{ connector: privyConnector, chainId: 1 }];
        mocks.useWalletClient.mockReturnValueOnce({ data: undefined, error });

        render();

        expect(mocks.loggerError).toHaveBeenCalledWith('[Perps] Failed to resolve the Privy wallet client', error);
    });
});
