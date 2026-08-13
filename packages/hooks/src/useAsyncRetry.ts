import { type DependencyList, useCallback, useState } from 'react';

import { type AsyncState, useAsync } from '#/useAsync.js';

export type AsyncStateRetry<T> = AsyncState<T> & {
    retry(): void;
};

/** Same state as `useAsync`, plus `retry()`. No-op while `loading` (react-use). */
export function useAsyncRetry<Result>(fn: () => Promise<Result>, deps: DependencyList = []): AsyncStateRetry<Result> {
    const [attempt, setAttempt] = useState(0);
    const state = useAsync(fn, [...deps, attempt]);
    const stateLoading = state.loading;

    const retry = useCallback(() => {
        if (stateLoading) return;
        setAttempt((currentAttempt) => currentAttempt + 1);
        // Caller owns `deps`, same contract as react-use.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [...deps, stateLoading]);

    return { ...state, retry };
}
