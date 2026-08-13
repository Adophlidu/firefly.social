import { type EffectCallback, useEffect } from 'react';

/** Runs `fn` once after mount. Same contract as react-use `useMount`. */
export function useMount(fn: EffectCallback) {
    // Caller owns `fn`; empty deps match react-use mount-only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(fn, []);
}
