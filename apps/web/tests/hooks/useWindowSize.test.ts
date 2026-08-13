/// @vitest-environment jsdom
import { useWindowSize } from '@dimensiondev/hooks/useWindowSize';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

describe('useWindowSize', () => {
    test('reads the viewport after mount and updates on resize', () => {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: 768 });

        const { result } = renderHook(() => useWindowSize());
        expect(result.current).toEqual({ width: 1024, height: 768 });

        act(() => {
            Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
            Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
            window.dispatchEvent(new Event('resize'));
        });
        expect(result.current).toEqual({ width: 1280, height: 900 });
    });
});
