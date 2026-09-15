/// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useHiddenTokens } from '#/hooks/useHiddenTokens.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { getHiddenTokens } from '#/providers/firefly/endpoint/tokenUserVisibility.js';

vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: vi.fn() }));
vi.mock('#/providers/firefly/endpoint/tokenUserVisibility.js', () => ({ getHiddenTokens: vi.fn() }));

const isLogin = vi.mocked(useIsLoginFirefly);
const fetchHidden = vi.mocked(getHiddenTokens);

function createWrapper() {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return function Wrapper({ children }: { children: ReactNode }) {
        return createElement(QueryClientProvider, { client: queryClient }, children);
    };
}

beforeEach(() => {
    isLogin.mockReturnValue(true);
    fetchHidden.mockReset();
});

describe('useHiddenTokens', () => {
    it('derives the hidden key set from the fetched list', async () => {
        fetchHidden.mockResolvedValue([
            { chain_id: 1, address: '0xABC' },
            { chain_id: 501, address: 'So11111111111111111111111111111111111111112' },
        ] as Awaited<ReturnType<typeof getHiddenTokens>>);

        const { result } = renderHook(() => useHiddenTokens(), { wrapper: createWrapper() });

        await waitFor(() => expect(result.current.hiddenKeys.size).toBe(2));
        expect(result.current.hiddenKeys.has('1:0xabc')).toBe(true);
    });

    // A fresh Set per render made every downstream `useMemo([hiddenKeys])` recompute
    // each render; the Solana token picker then called setState inside that memo on
    // every pass and crashed the Tips modal with React error #301.
    it('keeps the same Set reference across re-renders when the data is unchanged', async () => {
        fetchHidden.mockResolvedValue([{ chain_id: 1, address: '0xABC' }] as Awaited<
            ReturnType<typeof getHiddenTokens>
        >);

        const { result, rerender } = renderHook(() => useHiddenTokens(), { wrapper: createWrapper() });
        await waitFor(() => expect(result.current.hiddenKeys.size).toBe(1));

        const first = result.current.hiddenKeys;
        rerender();
        rerender();
        expect(result.current.hiddenKeys).toBe(first);
    });

    it('returns an empty set while logged out without fetching', () => {
        isLogin.mockReturnValue(false);
        const { result } = renderHook(() => useHiddenTokens(), { wrapper: createWrapper() });
        expect(result.current.hiddenKeys.size).toBe(0);
        expect(fetchHidden).not.toHaveBeenCalled();
    });
});
