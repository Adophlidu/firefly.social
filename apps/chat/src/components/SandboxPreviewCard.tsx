'use client';

import { SandboxPreviewCard as UiSandboxPreviewCard } from '@dimensiondev/ui/SandboxPreviewCard';
import { useLingui } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

import { useSandboxPreviewExpired } from '#/hooks/useSandboxPreviewExpired.js';
import { requestHostOpenMediaViewer } from '#/lib/iframeBridge.js';
import {
    isAllowedSandboxPreviewUrl,
    type SandboxPreview,
    sandboxPreviewKind,
    sandboxPreviewMayBeDirectory,
    sandboxPreviewOpensInPane,
    sandboxPreviewPageName,
} from '#/lib/sandboxPreview.js';
import { downloadSandboxPreview } from '#/lib/sandboxPreviewDownload.js';
import { fetchSandboxPreviewIsDirectoryListing, fetchSandboxPreviewLiveness } from '#/lib/sandboxPreviewLiveness.js';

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
    const [isDownloading, setIsDownloading] = useState(false);
    const probedExpired = useSandboxPreviewExpired(preview, !autoOpen);
    const previewExpired = clickedExpired || probedExpired;
    const url = preview.url;
    const pageName = preview.title ?? sandboxPreviewPageName(url) ?? t`Index`;
    const kind = preview.kind ?? sandboxPreviewKind(url);
    const autoOpenedRef = useRef(autoOpenedUrls.has(url));

    useEffect(() => {
        if (!autoOpen || previewExpired || autoOpenedRef.current || autoOpenedUrls.has(url)) return;
        if (!sandboxPreviewOpensInPane(kind)) return;
        autoOpenedRef.current = true;
        autoOpenedUrls.add(url);
        if (kind !== 'html' || !sandboxPreviewMayBeDirectory(url)) {
            requestHostOpenMediaViewer(url, pageName);
            return;
        }
        // A folder URL (often the bare sandbox root) may only serve the server's file list, e.g. an empty
        // "Directory listing for /" before the agent has written anything; leave that one to a click.
        void fetchSandboxPreviewIsDirectoryListing(url).then((listing) => {
            if (!listing) requestHostOpenMediaViewer(url, pageName);
        });
    }, [autoOpen, kind, pageName, previewExpired, url]);

    const openPreview = () => {
        if (isOpeningPreview || isDownloading || previewExpired) return;
        setIsOpeningPreview(true);
        void fetchSandboxPreviewLiveness(url)
            .then((status) => {
                if (status === 'expired') {
                    setClickedExpired(true);
                    return;
                }
                if (sandboxPreviewOpensInPane(kind)) {
                    requestHostOpenMediaViewer(url, pageName);
                    return;
                }
                // External kinds open a tab; never navigate to a non-sandbox URL.
                if (!isAllowedSandboxPreviewUrl(url)) return;
                window.open(url, '_blank', 'noopener,noreferrer');
            })
            .catch(() => undefined)
            .finally(() => {
                setIsOpeningPreview(false);
            });
    };

    const downloadPreview = () => {
        if (isOpeningPreview || isDownloading || previewExpired) return;
        setIsDownloading(true);
        void downloadSandboxPreview(url, pageName)
            .then((status) => {
                if (status === 'expired') setClickedExpired(true);
            })
            .catch(() => undefined)
            .finally(() => {
                setIsDownloading(false);
            });
    };

    return (
        <UiSandboxPreviewCard
            title={pageName}
            kind={kind}
            expired={previewExpired}
            busy={isOpeningPreview}
            downloading={isDownloading}
            onClick={openPreview}
            onDownload={downloadPreview}
        />
    );
});
