/// @vitest-environment jsdom

import { perpsQueryKeys } from '@dimensiondev/perps-react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePrefetchPerpsAccountGate } from '#/hooks/perps/usePrefetchPerpsAccountGate.js';

const USER = '0x1111111111111111111111111111111111111111';
const FALLBACK_BUILDER = '0x0dc7de089e145ecd11f2388efac04ce54d5b054e';
const REMOTE_BUILDER = '0x2222222222222222222222222222222222222222';

const mocks = vi.hoisted(() => ({
    info: {
        userAbstraction: vi.fn(),
        clearinghouseState: vi.fn(),
        spotClearinghouseState: vi.fn(),
        maxBuilderFee: vi.fn(),
    },
    getPerpsConfig: vi.fn(),
}));

vi.mock('@dimensiondev/perps-react', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/perps-react')>()),
    usePerpsClient: () => ({ info: mocks.info }),
}));
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({ getPerpsConfig: mocks.getPerpsConfig }),
}));

function Probe({ address }: { address: string | null }) {
    usePrefetchPerpsAccountGate(address);
    return null;
}

describe('usePrefetchPerpsAccountGate', () => {
    let root: Root;
    let queryClient: QueryClient;

    beforeAll(() => {
        (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    });
    afterAll(() => {
        delete (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
    });
    beforeEach(() => {
        for (const fn of Object.values(mocks.info)) fn.mockReset().mockResolvedValue(null);
        mocks.info.maxBuilderFee.mockResolvedValue(50);
        mocks.getPerpsConfig.mockReset();
        queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        root = createRoot(document.createElement('div'));
    });
    afterEach(() => {
        act(() => root.unmount());
        queryClient.clear();
    });

    async function render(address: string | null) {
        await act(async () => {
            root.render(createElement(QueryClientProvider, { client: queryClient }, createElement(Probe, { address })));
        });
    }

    it('does nothing without an address', async () => {
        mocks.getPerpsConfig.mockResolvedValue({ builderCode: '', rate: 0, referralCode: '' });
        await render(null);

        for (const fn of Object.values(mocks.info)) expect(fn).not.toHaveBeenCalled();
    });

    it('asks for the account mode, both balances and the fallback builder approval at once', async () => {
        // The fee config never resolves here, so nothing below waits on it.
        mocks.getPerpsConfig.mockReturnValue(new Promise(() => {}));
        await render(USER);

        expect(mocks.info.userAbstraction).toHaveBeenCalledWith({ user: USER }, expect.anything());
        expect(mocks.info.clearinghouseState).toHaveBeenCalledWith({ user: USER, dex: '' }, expect.anything());
        expect(mocks.info.spotClearinghouseState).toHaveBeenCalledWith({ user: USER }, expect.anything());
        expect(mocks.info.maxBuilderFee).toHaveBeenCalledWith(
            { user: USER, builder: FALLBACK_BUILDER },
            expect.anything(),
        );
    });

    it('asks again for a different builder once the backend config arrives', async () => {
        mocks.getPerpsConfig.mockResolvedValue({ builderCode: REMOTE_BUILDER, rate: 50, referralCode: 'REMOTE' });
        await render(USER);

        await vi.waitFor(() =>
            expect(mocks.info.maxBuilderFee).toHaveBeenCalledWith(
                { user: USER, builder: REMOTE_BUILDER },
                expect.anything(),
            ),
        );
        await vi.waitFor(() =>
            expect(queryClient.getQueryData(perpsQueryKeys.maxBuilderFee(USER, REMOTE_BUILDER))).toBe(50),
        );
    });
});
