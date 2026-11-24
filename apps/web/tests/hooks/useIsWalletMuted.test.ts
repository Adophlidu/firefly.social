/// @vitest-environment jsdom
import { Source } from '@dimensiondev/enums';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useIsWalletMuted } from '#/hooks/useIsWalletMuted.js';

const { queryMutedProfile } = vi.hoisted(() => ({ queryMutedProfile: vi.fn() }));
vi.mock('#/batches/queryMutedProfiles.js', () => ({ queryMutedProfile }));

const ADDRESS = '0xAbCdEf0000000000000000000000000000000001';

describe('useIsWalletMuted', () => {
    let client: QueryClient;
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);

    beforeEach(() => {
        vi.clearAllMocks();
        client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    });

    test('looks the wallet up through the mute batcher', async () => {
        queryMutedProfile.mockResolvedValue(true);
        const { result } = renderHook(() => useIsWalletMuted(ADDRESS), { wrapper });

        await waitFor(() => expect(result.current.data).toBe(true));
        expect(queryMutedProfile).toHaveBeenCalledWith(Source.Wallet, ADDRESS.toLowerCase());
    });

    test('treats an unknown result as not muted', async () => {
        queryMutedProfile.mockResolvedValue(undefined);
        const { result } = renderHook(() => useIsWalletMuted(ADDRESS), { wrapper });

        await waitFor(() => expect(result.current.data).toBe(false));
    });

    test('does not refetch when a feed row remounts', async () => {
        queryMutedProfile.mockResolvedValue(false);
        const first = renderHook(() => useIsWalletMuted(ADDRESS), { wrapper });
        await waitFor(() => expect(first.result.current.data).toBe(false));
        first.unmount();

        const second = renderHook(() => useIsWalletMuted(ADDRESS), { wrapper });
        expect(second.result.current.data).toBe(false);
        expect(queryMutedProfile).toHaveBeenCalledTimes(1);
    });
});
