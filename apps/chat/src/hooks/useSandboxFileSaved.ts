import { getSandboxFile, subscribeSandboxFiles } from '@dimensiondev/ui/sandboxFiles';
import { useEffect, useState } from 'react';

/** True once this browser holds an offline copy of the sandbox file at `url`. */
export function useSandboxFileSaved(url: string, enabled: boolean): boolean {
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;
        const check = () => {
            void getSandboxFile(url)
                .then((record) => {
                    if (!cancelled) setSaved(record?.size !== null && record?.size !== undefined);
                })
                .catch(() => {
                    if (!cancelled) setSaved(false);
                });
        };
        check();
        const unsubscribe = subscribeSandboxFiles(check);
        return () => {
            cancelled = true;
            unsubscribe();
        };
    }, [url, enabled]);

    return enabled && saved;
}
