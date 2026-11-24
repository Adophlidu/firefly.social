/// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { useObjectUrl } from '#/hooks/useObjectUrl.js';

describe('useObjectUrl', () => {
    let counter = 0;

    beforeEach(() => {
        counter = 0;
        URL.createObjectURL = vi.fn(() => `blob:test/${++counter}`);
        URL.revokeObjectURL = vi.fn();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    test('returns null without a blob', () => {
        const { result } = renderHook(() => useObjectUrl(null));
        expect(result.current).toBeNull();
        expect(URL.createObjectURL).not.toHaveBeenCalled();
    });

    test('revokes the previous URL when the blob changes and on unmount', () => {
        const first = new Blob(['a']);
        const second = new Blob(['b']);
        const { result, rerender, unmount } = renderHook(({ blob }) => useObjectUrl(blob), {
            initialProps: { blob: first },
        });
        expect(result.current).toBe('blob:test/1');

        rerender({ blob: second });
        expect(result.current).toBe('blob:test/2');
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test/1');

        unmount();
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test/2');
    });
});
