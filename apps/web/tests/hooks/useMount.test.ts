/// @vitest-environment jsdom
import { useMount } from '@dimensiondev/hooks/useMount';
import { renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

describe('useMount', () => {
    test('runs the callback once on mount', () => {
        const fn = vi.fn();
        const { rerender } = renderHook(() => useMount(fn));

        expect(fn).toHaveBeenCalledTimes(1);
        rerender();
        expect(fn).toHaveBeenCalledTimes(1);
    });
});
