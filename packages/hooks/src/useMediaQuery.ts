import { useEffect, useState } from 'react';

// Initialize to false (equivalent to usehooks-ts `initializeWithValue: false`)
// to prevent hydration mismatch (React Error #418).
export function useMediaQuery(query: string): boolean {
    const [matches, setMatches] = useState(false);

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
