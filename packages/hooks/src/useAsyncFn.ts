import { type DependencyList, useCallback, useEffect, useRef, useState } from 'react';

export interface AsyncState<T> {
    loading: boolean;
    error?: Error;
    value?: T;
}

function useIsMountedRef() {
    const mounted = useRef(false);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    return mounted;
}

/**
 * Manual async callback with `{ loading, error, value }` state.
 * Matches Firefly's patched `react-use` `useAsyncFn`: rejected promises throw,
 * and `loading` is not set again while a call is already in flight.
 */
export function useAsyncFn<Fn extends (...args: never[]) => Promise<unknown>>(
    fn: Fn,
    deps: DependencyList = [],
    initialState: AsyncState<Awaited<ReturnType<Fn>>> = { loading: false },
): [AsyncState<Awaited<ReturnType<Fn>>>, (...args: Parameters<Fn>) => ReturnType<Fn>] {
    const lastCallId = useRef(0);
    const isMounted = useIsMountedRef();
    const [state, setState] = useState<AsyncState<Awaited<ReturnType<Fn>>>>(initialState);
    const call = fn as unknown as (...fnArgs: Parameters<Fn>) => ReturnType<Fn>;

    const callback = useCallback((...args: Parameters<Fn>): ReturnType<Fn> => {
        lastCallId.current += 1;
        const callId = lastCallId.current;
        setState((prev) => {
            if (prev.loading) return prev;
            return { ...prev, loading: true };
        });
        return call(...args).then(
            (value: Awaited<ReturnType<Fn>>) => {
                if (isMounted.current && callId === lastCallId.current) {
                    setState({ value, loading: false });
                }
                return value;
            },
            (error: Error) => {
                if (isMounted.current && callId === lastCallId.current) {
                    setState({ error, loading: false });
                }
                throw error;
            },
        ) as ReturnType<Fn>;
        // Caller owns `deps`, same contract as react-use.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);

    return [state, callback];
}
