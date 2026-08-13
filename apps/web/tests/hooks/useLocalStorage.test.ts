/// @vitest-environment jsdom
import { useLocalStorage } from '@dimensiondev/hooks/useLocalStorage';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';

const KEY = 'useLocalStorage-test';

afterEach(() => {
    window.localStorage.removeItem(KEY);
});

describe('useLocalStorage', () => {
    test('reads the stored JSON value after mount', () => {
        window.localStorage.setItem(KEY, JSON.stringify(true));
        const { result } = renderHook(() => useLocalStorage(KEY, false));
        expect(result.current[0]).toBe(true);
    });

    test('writes JSON on set and keeps the in-memory value in sync', () => {
        const { result } = renderHook(() => useLocalStorage(KEY, false));
        expect(result.current[0]).toBe(false);

        act(() => {
            result.current[1](true);
        });
        expect(result.current[0]).toBe(true);
        expect(window.localStorage.getItem(KEY)).toBe('true');
    });
});
