import { type DependencyList, type EffectCallback, useEffect, useRef } from 'react';

/** Like `useEffect`, but skips the first run (updates only). */
export function useUpdateEffect(effect: EffectCallback, deps?: DependencyList) {
    const isFirst = useRef(true);

    useEffect(() => {
        if (isFirst.current) {
            isFirst.current = false;
            return;
        }
        return effect();
        // Caller owns `deps`, same contract as `useEffect`.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
}
