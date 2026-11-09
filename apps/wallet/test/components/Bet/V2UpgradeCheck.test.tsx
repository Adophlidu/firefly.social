/// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { V2UpgradeCheck } from '#/components/Bet/V2UpgradeCheck.js';
import { InvalidPolymarketAccountError } from '#/constants/error.js';

const mocks = vi.hoisted(() => ({ getPolymarketAccount: vi.fn() }));

vi.mock('#/components/Bet/V2UpgradeModal.js', () => ({ V2UpgradeModal: () => <div data-testid="upgrade" /> }));
vi.mock('#/components/LoadingPanel.js', () => ({ LoadingPanel: () => <div data-testid="loading" /> }));
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({
        getPolymarketAccount: mocks.getPolymarketAccount,
        getPolymarketUpgradeTask: vi.fn(async () => ({ is_upgraded: true })),
    }),
}));

let root: Root;
let container: HTMLDivElement;
let queryClient: QueryClient;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

async function render() {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () => {
        root.render(
            <QueryClientProvider client={queryClient}>
                <V2UpgradeCheck>
                    <div data-testid="page" />
                </V2UpgradeCheck>
            </QueryClientProvider>,
        );
    });
}

function find(testId: string) {
    return container.querySelector(`[data-testid="${testId}"]`);
}

// Query observers notify on a later macrotask, so a state change reaches React only after this.
async function flushQueryNotifications() {
    await act(async () => {
        await new Promise((resolve) => setTimeout(resolve));
    });
}

describe('V2UpgradeCheck without a predict account', () => {
    beforeAll(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    });

    afterAll(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
    });

    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        mocks.getPolymarketAccount.mockReset();
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
    });

    it('waits for the first account result', async () => {
        mocks.getPolymarketAccount.mockImplementation(() => new Promise(() => {}));
        await render();

        expect(find('loading')).not.toBeNull();
        expect(find('page')).toBeNull();
    });

    it('keeps the page mounted while a refetch confirms there is no account', async () => {
        mocks.getPolymarketAccount.mockRejectedValue(new InvalidPolymarketAccountError());
        await render();
        await vi.waitFor(() => expect(find('page')).not.toBeNull());
        const page = find('page');

        let settle = (_error: Error) => {};
        mocks.getPolymarketAccount.mockImplementationOnce(() => new Promise((_, reject) => (settle = reject)));
        let refresh = Promise.resolve();
        await act(async () => {
            refresh = queryClient.invalidateQueries();
        });
        await flushQueryNotifications();

        expect(queryClient.getQueryState(['getPolymarketAccount'])?.status).toBe('pending');
        expect(find('loading')).toBeNull();
        expect(find('page')).toBe(page);

        await act(async () => {
            settle(new InvalidPolymarketAccountError());
            await refresh;
        });
        expect(find('page')).toBe(page);
    });

    it('waits again when the account query is reset', async () => {
        mocks.getPolymarketAccount.mockRejectedValue(new InvalidPolymarketAccountError());
        await render();
        await vi.waitFor(() => expect(find('page')).not.toBeNull());

        mocks.getPolymarketAccount.mockImplementationOnce(() => new Promise(() => {}));
        await act(async () => {
            void queryClient.resetQueries();
        });
        await flushQueryNotifications();

        expect(find('loading')).not.toBeNull();
        expect(find('page')).toBeNull();
    });
});
