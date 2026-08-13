import { type Dispatch, type SetStateAction, useCallback, useEffect, useState } from 'react';

export function useLocalStorage<T>(key: string, initialValue: T): [T, Dispatch<SetStateAction<T>>] {
    const [value, setValue] = useState(initialValue);

    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(key);
            if (raw !== null) setValue(JSON.parse(raw) as T);
        } catch {
            // Keep initialValue when storage is unavailable or the stored value is not JSON.
        }
    }, [key]);

    const setStoredValue = useCallback(
        (next: SetStateAction<T>) => {
            setValue((prev) => {
                const resolved = typeof next === 'function' ? (next as (current: T) => T)(prev) : next;
                try {
                    window.localStorage.setItem(key, JSON.stringify(resolved));
                } catch {
                    // Ignore write failures (private mode, quota).
                }

                return resolved;
            });
        },
        [key],
    );

    return [value, setStoredValue];
}
