/// @vitest-environment jsdom
import { useUpdateEffect } from '@dimensiondev/hooks/useUpdateEffect';
import { renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

describe('useUpdateEffect', () => {
    test('skips the first run and fires on later dependency changes', () => {
        const effect = vi.fn();
        const { rerender } = renderHook(({ value }: { value: number }) => useUpdateEffect(effect, [value]), {
            initialProps: { value: 0 },
        });

        expect(effect).not.toHaveBeenCalled();

        rerender({ value: 1 });
        expect(effect).toHaveBeenCalledTimes(1);
    });
});
