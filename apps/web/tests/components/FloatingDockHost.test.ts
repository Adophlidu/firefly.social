/// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { presenceState, uidState, pathnameState } = vi.hoisted(() => ({
    presenceState: {
        set: (_value: { isPresent: boolean; isOpen: boolean; isSlotVisible: boolean }) => {},
        initial: { isPresent: true, isOpen: false, isSlotVisible: true },
    },
    uidState: {
        set: (_value: string | null) => {},
        initial: 'uid-1' as string | null,
    },
    pathnameState: { current: '/perpetuals/BTC' },
}));

vi.mock('@dimensiondev/hooks/useMediaQuery', () => ({ useMediaQuery: () => true }));
vi.mock('next/navigation.js', () => ({ useSelectedLayoutSegments: () => ['(perps)'] }));
vi.mock('#/components/AgentProvider.js', () => ({ useAgent: () => null }));
vi.mock('#/components/FloatingDock.js', () => ({ FloatingDock: () => null }));
vi.mock('#/esm/navigation.js', () => ({ usePathname: () => pathnameState.current }));
vi.mock('#/hooks/useCurrentFireflyAccountUID.js', async () => {
    const { useState } = await import('react');
    return {
        useCurrentFireflyAccountUID: () => {
            const [value, setValue] = useState(uidState.initial);
            uidState.set = setValue;
            return value;
        },
    };
});
vi.mock('#/hooks/useOpenContextualFireflyWallet.js', () => ({ useOpenContextualFireflyWallet: () => vi.fn() }));
vi.mock('#/hooks/useWalletDockPresence.js', async () => {
    const { useState } = await import('react');
    return {
        useWalletDockPresence: () => {
            const [value, setValue] = useState(presenceState.initial);
            presenceState.set = setValue;
            return value;
        },
    };
});

import { FloatingDockHost } from '#/components/FloatingDockHost.js';
import { resetDockStoreForTest, useDockStore } from '#/store/useDockStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

describe('FloatingDockHost ghost wallet cleanup', () => {
    beforeEach(() => {
        vi.spyOn(document.documentElement, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1440, 0));
        presenceState.initial = { isPresent: true, isOpen: false, isSlotVisible: true };
        uidState.initial = 'uid-1';
        pathnameState.current = '/perpetuals/BTC';
        resetDockStoreForTest();
        useGlobalState.getState().updateFireflyWalletIsOpen(false);
    });

    afterEach(() => {
        cleanup();
        resetDockStoreForTest();
        useGlobalState.getState().updateFireflyWalletIsOpen(false);
    });

    test('closes ghost wallet panel and resets global wallet open state when wallet ceases to be present', () => {
        render(createElement(FloatingDockHost));

        act(() => {
            useGlobalState.getState().updateFireflyWalletIsOpen(true);
        });
        expect(useDockStore.getState().panels.wallet).toBe('expanded');
        expect(useDockStore.getState().expandedOrder).toEqual(['wallet']);

        // Simulate sign-out / missing Privy wallet / whiteboard route where wallet is no longer present.
        act(() => {
            presenceState.set({ isPresent: false, isOpen: false, isSlotVisible: false });
        });

        expect(useDockStore.getState().panels.wallet).toBe('closed');
        expect(useDockStore.getState().expandedOrder).toEqual([]);
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(false);
    });

    test('closes wallet panel when the signed-in Firefly account UID changes', () => {
        render(createElement(FloatingDockHost));

        act(() => {
            useGlobalState.getState().updateFireflyWalletIsOpen(true);
        });
        expect(useDockStore.getState().panels.wallet).toBe('expanded');

        act(() => {
            uidState.set('uid-2');
        });

        expect(useDockStore.getState().panels.wallet).toBe('closed');
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(false);
    });
});
