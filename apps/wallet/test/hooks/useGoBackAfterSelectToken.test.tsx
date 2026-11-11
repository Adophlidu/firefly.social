/// @vitest-environment jsdom

import { SwapFromPage } from '@dimensiondev/enums';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useGoBackAfterSelectToken } from '#/hooks/swap/useGoBackAfterSelectToken.js';

const mocks = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));

let goBack: ReturnType<typeof useGoBackAfterSelectToken> | undefined;
let root: Root;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function Harness({ from }: { from?: SwapFromPage }) {
    goBack = useGoBackAfterSelectToken(from);
    return null;
}

async function renderHook(from?: SwapFromPage) {
    await act(async () => {
        root.render(createElement(Harness, { from }));
    });
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    mocks.navigate.mockClear();
    root = createRoot(document.createElement('div'));
});

afterEach(() => {
    act(() => root.unmount());
    goBack = undefined;
});

describe('useGoBackAfterSelectToken', () => {
    it('keeps the Transfer pair when cancelling without a picked token', async () => {
        await renderHook(SwapFromPage.Transfer);

        goBack?.({ transferFrom: 'predictions', transferTo: 'tokens' });

        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { address: undefined, chainId: undefined, from: 'predictions', to: 'tokens' },
            replace: true,
        });
    });

    it('echoes the picked token together with the Transfer pair', async () => {
        await renderHook(SwapFromPage.Transfer);

        goBack?.({
            token: { address: '0x1234567890abcdef1234567890abcdef12345678', chainId: 1 },
            transferFrom: 'predictions',
            transferTo: 'tokens',
        });

        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: {
                address: '0x1234567890abcdef1234567890abcdef12345678',
                chainId: 1,
                from: 'predictions',
                to: 'tokens',
            },
            replace: true,
        });
    });

    it('omits to when the Transfer To account is still unchosen', async () => {
        await renderHook(SwapFromPage.Transfer);

        goBack?.({ transferFrom: 'tokens' });

        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { address: undefined, chainId: undefined, from: 'tokens', to: undefined },
            replace: true,
        });
    });

    it('passes only the token for non-Transfer pages', async () => {
        await renderHook(SwapFromPage.Swap);

        goBack?.({ token: { address: '0x1234567890abcdef1234567890abcdef12345678', chainId: 1 } });

        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/swap',
            search: { address: '0x1234567890abcdef1234567890abcdef12345678', chainId: 1 },
            replace: true,
        });
    });

    it('navigates without search when a non-Transfer page is cancelled', async () => {
        await renderHook(SwapFromPage.BetDeposit);

        goBack?.();

        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/bet/deposit', search: undefined, replace: true });
    });
});
