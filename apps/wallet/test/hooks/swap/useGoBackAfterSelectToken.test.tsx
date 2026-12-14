/// @vitest-environment jsdom

import { SwapFromPage } from '@dimensiondev/enums';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useGoBackAfterSelectToken } from '#/hooks/swap/useGoBackAfterSelectToken.js';

const mocks = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));

const POLYGON_USDC = '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359';

let goBack: ReturnType<typeof useGoBackAfterSelectToken>;
let root: Root;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function Harness({ from }: { from: SwapFromPage }) {
    goBack = useGoBackAfterSelectToken(from);
    return null;
}

async function render(from: SwapFromPage) {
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
    root = createRoot(document.createElement('div'));
});

afterEach(() => {
    act(() => root.unmount());
    vi.clearAllMocks();
});

describe('useGoBackAfterSelectToken — Transfer round trip', () => {
    it('restores a Tokens → Cards pair and its anchor with the picked token', async () => {
        await render(SwapFromPage.Transfer);
        goBack({
            token: { address: POLYGON_USDC, chainId: 137 },
            transferFrom: 'tokens',
            transferTo: 'cards',
            anchor: 'cards',
        });

        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { address: POLYGON_USDC, chainId: 137, from: 'tokens', to: 'cards', anchor: 'cards' },
            replace: true,
        });
    });

    it('leaves the anchor out of an unanchored page and keeps an unchosen To unset', async () => {
        await render(SwapFromPage.Transfer);
        goBack({ token: { address: POLYGON_USDC, chainId: 137 }, transferFrom: 'tokens' });

        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { address: POLYGON_USDC, chainId: 137, from: 'tokens', to: undefined },
            replace: true,
        });
    });

    it('gives other pages only the token', async () => {
        await render(SwapFromPage.PerpsDeposit);
        goBack({ token: { address: POLYGON_USDC, chainId: 137 } });

        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/perps/deposit',
            search: { address: POLYGON_USDC, chainId: 137 },
            replace: true,
        });
    });
});
