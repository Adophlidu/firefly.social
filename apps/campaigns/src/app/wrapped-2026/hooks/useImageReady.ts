import { useEffect, useState } from 'react';

/** True once the image at `url` is decoded, or has failed, so it shows up in the same frame as the rest. */
export function useImageReady(url: string | null) {
    const [settledUrl, setSettledUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!url) return;
        let cancelled = false;
        const image = new Image();
        image.src = url;
        // A broken avatar falls back to the initial; it must not hold the page back.
        image
            .decode()
            .catch(() => {})
            .finally(() => {
                if (!cancelled) setSettledUrl(url);
            });
        return () => {
            cancelled = true;
        };
    }, [url]);

    return !url || settledUrl === url;
}
