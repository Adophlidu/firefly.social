import { useEffect, useState } from 'react';

// Default `false` matches usehooks-ts `initializeWithValue: false` and avoids
// hydration mismatch (React Error #418). Pass `true` only when the first paint
// should assume the query matches (e.g. desktop-first dialogs).
export function useMediaQuery(query: string, defaultValue = false): boolean {
    const [matches, setMatches] = useState(defaultValue);

    useEffect(() => {
        const mql = window.matchMedia(query);
        setMatches(mql.matches);

        const onChange = () => {
            setMatches(mql.matches);
        };

        mql.addEventListener('change', onChange);
        return () => {
            mql.removeEventListener('change', onChange);
        };
    }, [query]);

    return matches;
}

export function useIsLarge(constraintType: 'min' | 'max' = 'min') {
    return useMediaQuery(`(${constraintType}-width: 1280px)`);
}

export function useIsMedium(constraintType: 'min' | 'max' = 'min') {
    return useMediaQuery(`(${constraintType}-width: 619px)`);
}

export function useIsSmall(constraintType: 'min' | 'max' = 'min') {
    return useMediaQuery(`(${constraintType}-width: 320px)`);
}
