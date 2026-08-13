import { useCallback, useEffect, useRef, useState } from 'react';

export function useCopyText(text: string) {
    const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        return () => clearTimeout(timerRef.current);
    }, []);

    const handleCopy = useCallback(
        (immediateText?: string) => {
            void navigator.clipboard.writeText(immediateText ?? text);
            setCopied(true);
            clearTimeout(timerRef.current);
            timerRef.current = setTimeout(setCopied, 1500, false);
        },
        [text],
    );

    return [copied, handleCopy] as const;
}
