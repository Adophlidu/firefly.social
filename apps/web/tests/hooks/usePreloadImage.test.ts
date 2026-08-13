/// @vitest-environment jsdom
import { usePreloadImage } from '@dimensiondev/hooks/usePreloadImage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

function createWrapper() {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return function Wrapper({ children }: { children: ReactNode }) {
        return createElement(QueryClientProvider, { client: queryClient }, children);
    };
}

let shouldFail = false;

class MockImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    private _src = '';
    get src() {
        return this._src;
    }
    set src(value: string) {
        this._src = value;
        queueMicrotask(() => (shouldFail ? this.onerror?.() : this.onload?.()));
    }
}

describe('usePreloadImage', () => {
    beforeEach(() => {
        shouldFail = false;
        vi.stubGlobal('Image', MockImage as unknown as typeof Image);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test('resolves once the image finishes loading', async () => {
        const { result } = renderHook(() => usePreloadImage('https://example.com/a.png'), {
            wrapper: createWrapper(),
        });

        expect(result.current.isLoading).toBe(true);
        await waitFor(() => expect(result.current.isSuccess).toBe(true));
    });

    test('is disabled when the URL is undefined', () => {
        const { result } = renderHook(() => usePreloadImage(undefined), { wrapper: createWrapper() });
        expect(result.current.fetchStatus).toBe('idle');
        expect(result.current.isLoading).toBe(false);
    });

    test('is disabled when enabled=false', () => {
        const { result } = renderHook(() => usePreloadImage('https://example.com/a.png', false), {
            wrapper: createWrapper(),
        });
        expect(result.current.fetchStatus).toBe('idle');
    });

    test('surfaces an error when the image fails to load', async () => {
        shouldFail = true;
        const { result } = renderHook(() => usePreloadImage('https://example.com/broken.png'), {
            wrapper: createWrapper(),
        });

        await waitFor(() => expect(result.current.isError).toBe(true));
        expect(result.current.isLoading).toBe(false);
    });
});
