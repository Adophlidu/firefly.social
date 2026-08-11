'use client';

import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

export interface StickerMessageProps {
    url: string;
    fallbackUrl?: string;
    onPreview: (url: string) => void;
}

export const StickerMessage = memo(function StickerMessage({ url, fallbackUrl, onPreview }: StickerMessageProps) {
    // useLingui's t reads the i18n instance from React context (I18nProvider/setI18n),
    // unlike @lingui/core/macro's t which reads a module-scope singleton — the latter
    // can resolve to an un-activated instance when this "use client" component SSRs
    // in a different Next.js bundle chunk than the one that called i18n.activate().
    const { t } = useLingui();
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
                <Trans>Unsupported message</Trans>
            </div>
        );
    }

    return (
        <button
            type="button"
            className="flex max-h-48 max-w-48 items-center justify-center overflow-hidden rounded-2xl"
            aria-label={t`Preview sticker`}
            onClick={() => onPreview(currentUrl)}
        >
            {/* Orb stickers can use user-defined hosts that are not compatible with Next Image's allowlist. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                key={currentUrl}
                ref={imageRef}
                src={currentUrl}
                alt={t`Sticker`}
                className="block max-h-48 max-w-48 object-contain"
                onError={handleImageError}
            />
        </button>
    );
});
