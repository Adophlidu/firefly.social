'use client';

import { SandboxPreviewCard as UiSandboxPreviewCard } from '@dimensiondev/ui/SandboxPreviewCard';
import { useLingui } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

import { useSandboxPreviewExpired } from '#/hooks/useSandboxPreviewExpired.js';
import { requestHostOpenMediaViewer } from '#/lib/iframeBridge.js';
import { type SandboxPreview, sandboxPreviewPageName } from '#/lib/sandboxPreview.js';
import { fetchSandboxPreviewLiveness } from '#/lib/sandboxPreviewLiveness.js';

const autoOpenedUrls = new Set<string>();

interface SandboxPreviewCardProps {
    preview: SandboxPreview;
    /** Auto-open the host media viewer once while the turn is still streaming. */
    autoOpen: boolean;
}

export const SandboxPreviewCard = memo(function SandboxPreviewCard({ preview, autoOpen }: SandboxPreviewCardProps) {
    const { t } = useLingui();
    const [clickedExpired, setClickedExpired] = useState(false);
    const [isOpeningPreview, setIsOpeningPreview] = useState(false);
    const probedExpired = useSandboxPreviewExpired(preview, !autoOpen);
    const previewExpired = clickedExpired || probedExpired;
    const url = preview.url;
    const pageName = sandboxPreviewPageName(url) ?? t`Index`;
    const autoOpenedRef = useRef(autoOpenedUrls.has(url));

    useEffect(() => {
        if (!autoOpen || previewExpired || autoOpenedRef.current || autoOpenedUrls.has(url)) return;
        autoOpenedRef.current = true;
        autoOpenedUrls.add(url);
        requestHostOpenMediaViewer(url, pageName);
    }, [autoOpen, pageName, previewExpired, url]);

    const openPreview = () => {
        if (isOpeningPreview || previewExpired) return;
        setIsOpeningPreview(true);
        void fetchSandboxPreviewLiveness(url)
            .then((status) => {
                if (status === 'expired') {
                    setClickedExpired(true);
                    return;
                }
                requestHostOpenMediaViewer(url, pageName);
            })
            .catch(() => undefined)
            .finally(() => {
                setIsOpeningPreview(false);
            });
    };

    return (
        <UiSandboxPreviewCard title={pageName} expired={previewExpired} busy={isOpeningPreview} onClick={openPreview} />
    );
});
