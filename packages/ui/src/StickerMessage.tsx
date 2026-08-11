'use client';

import { memo, type ReactNode, useEffect, useRef, useState } from 'react';

export interface StickerMessageProps {
    url: string;
    fallbackUrl?: string;
    onPreview: (url: string) => void;
    unsupportedMessageLabel: ReactNode;
    previewLabel: string;
    stickerAltLabel: string;
}

export const StickerMessage = memo(function StickerMessage({
    url,
    fallbackUrl,
    onPreview,
    unsupportedMessageLabel,
    previewLabel,
    stickerAltLabel,
}: StickerMessageProps) {
    const [currentUrl, setCurrentUrl] = useState<string | null>(url);
    const imageRef = useRef<HTMLImageElement>(null);

    const handleImageError = () => {
        setCurrentUrl((value) => (value === url && fallbackUrl && fallbackUrl !== url ? fallbackUrl : null));
    };

    // SSR HTML can fail the image before React attaches onError; recover on mount/url change.
    useEffect(() => {
        const image = imageRef.current;
        if (!image || !currentUrl) return;
        if (image.complete && image.naturalHeight === 0) {
            setCurrentUrl((value) => (value === url && fallbackUrl && fallbackUrl !== url ? fallbackUrl : null));
        }
    }, [currentUrl, url, fallbackUrl]);

    if (!currentUrl) {
        return (
            <div className="border-line bg-lightBg text-second rounded-2xl border px-4 py-3 text-sm">
                {unsupportedMessageLabel}
            </div>
        );
    }

    return (
        <button
            type="button"
            className="flex max-h-48 max-w-48 items-center justify-center overflow-hidden rounded-2xl"
            aria-label={previewLabel}
            onClick={() => onPreview(currentUrl)}
        >
            {/* Orb stickers can use user-defined hosts that are not compatible with Next Image's allowlist. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                key={currentUrl}
                ref={imageRef}
                src={currentUrl}
                alt={stickerAltLabel}
                className="block max-h-48 max-w-48 object-contain"
                onError={handleImageError}
            />
        </button>
    );
});
