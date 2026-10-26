import { useRouter } from '@bprogress/next';
import { useCallback } from 'react';

export function useUpdateParams() {
    const router = useRouter();

    return useCallback(
        (patch: URLSearchParams, pathname?: string, remove?: string[]) => {
            const params = new URLSearchParams(location.search);
            patch.forEach((value, key) => params.set(key, value));
            remove?.forEach((key) => params.delete(key));
            router.replace(`${pathname ?? location.pathname}?${params.toString()}`);
        },
        [router],
    );
}
