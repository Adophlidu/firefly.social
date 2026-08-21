'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { EyeIcon } from '@heroicons/react/24/outline';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

import { useSandboxPreviewExpired } from '#/hooks/useSandboxPreviewExpired.js';
import { requestHostOpenMediaViewer } from '#/lib/iframeBridge.js';
import type { SandboxPreview } from '#/lib/sandboxPreview.js';
import { fetchSandboxPreviewLiveness } from '#/lib/sandboxPreviewLiveness.js';

const autoOpenedUrls = new Set<string>();

interface SandboxPreviewButtonProps {
    preview: SandboxPreview;
    title: string;
    /** Auto-open the host media viewer once while the turn is still streaming. */
    autoOpen: boolean;
}

export const SandboxPreviewButton = memo(function SandboxPreviewButton({
    preview,
    title,
    autoOpen,
}: SandboxPreviewButtonProps) {
    const { t } = useLingui();
    const [clickedExpired, setClickedExpired] = useState(false);
    const [isOpeningPreview, setIsOpeningPreview] = useState(false);
    const probedExpired = useSandboxPreviewExpired(preview, !autoOpen);
    const previewExpired = clickedExpired || probedExpired;
    const url = preview.url;
    const autoOpenedRef = useRef(autoOpenedUrls.has(url));

    useEffect(() => {
        if (!autoOpen || previewExpired || autoOpenedRef.current || autoOpenedUrls.has(url)) return;
        autoOpenedRef.current = true;
        autoOpenedUrls.add(url);
        requestHostOpenMediaViewer(url, title);
    }, [autoOpen, previewExpired, title, url]);

    if (previewExpired) {
        return (
            <span className="shrink-0 text-xs text-danger">
                <Trans>This preview has expired</Trans>
            </span>
        );
    }

    return (
        <button
            type="button"
            disabled={isOpeningPreview}
            aria-busy={isOpeningPreview}
            className={classNames(
                'flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-lightBg px-2 text-xs font-bold text-main',
                isOpeningPreview ? 'cursor-wait opacity-70' : 'hover:bg-line',
            )}
            onClick={() => {
                if (isOpeningPreview) return;
                setIsOpeningPreview(true);
                void fetchSandboxPreviewLiveness(url)
                    .then((status) => {
                        if (status === 'expired') {
                            setClickedExpired(true);
                            return;
                        }
                        requestHostOpenMediaViewer(url, title);
                    })
                    .catch(() => undefined)
                    .finally(() => {
                        setIsOpeningPreview(false);
                    });
            }}
        >
            {isOpeningPreview ? (
                <span className="inline-flex size-3 shrink-0 animate-spin">
                    <LoadingIcon size={12} animate={false} />
                </span>
            ) : (
                <EyeIcon width={12} height={12} />
            )}
            {isOpeningPreview ? t`Opening...` : t`Open Preview`}
        </button>
    );
});
