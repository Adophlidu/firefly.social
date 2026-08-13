import { useEffect, useState } from 'react';

// Default `{ width: 0, height: 0 }` avoids hydration mismatch (React Error #418).
// The real viewport size is applied after mount.
export function useWindowSize() {
    const [size, setSize] = useState({ width: 0, height: 0 });

    useEffect(() => {
        const update = () => {
            setSize({ width: window.innerWidth, height: window.innerHeight });
        };
        update();
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, []);

    return size;
}
