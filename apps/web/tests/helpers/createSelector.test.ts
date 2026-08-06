/// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { create } from 'zustand';

import { createSelectors } from '#/helpers/createSelector.js';

interface TestState {
    accounts: string[];
    count: number;
}

describe('createSelectors', () => {
    it('keeps a shallow-equal custom selector result stable', () => {
        const store = create<TestState>(() => ({
            accounts: ['alice', 'internal'],
            count: 0,
        }));
        const useStore = createSelectors(store, {
            accounts: (state) => state.accounts.filter((account) => account !== 'internal'),
        });

        const { result } = renderHook(() => useStore.use.accounts());
        const initialAccounts = result.current;

        act(() => store.setState({ count: 1 }));

        expect(result.current).toBe(initialAccounts);
        expect(result.current).toEqual(['alice']);
    });
});
