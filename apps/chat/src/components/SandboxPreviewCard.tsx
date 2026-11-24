'use client';

import { getSandboxFile } from '@dimensiondev/ui/sandboxFiles';
import { SandboxPreviewCard as UiSandboxPreviewCard } from '@dimensiondev/ui/SandboxPreviewCard';
import { useLingui } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

import { useSandboxFileSaved } from '#/hooks/useSandboxFileSaved.js';
import { useSandboxPreviewExpired } from '#/hooks/useSandboxPreviewExpired.js';
import { isEmbedded, requestHostOpenMediaViewer } from '#/lib/iframeBridge.js';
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
    /** The turn is still streaming; the card probes whether the sandbox is alive only once it settles. */
    streaming: boolean;
    /** Auto-open the host media viewer once while the turn is still streaming. */
    autoOpen: boolean;
}

export const SandboxPreviewCard = memo(function SandboxPreviewCard({
    preview,
    streaming,
    autoOpen,
}: SandboxPreviewCardProps) {
    const { t } = useLingui();
    const [clickedExpired, setClickedExpired] = useState(false);
    const [isOpeningPreview, setIsOpeningPreview] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const probedExpired = useSandboxPreviewExpired(preview, !streaming);
    const previewExpired = clickedExpired || probedExpired;
    const url = preview.url;
    // A stopped sandbox still opens from the copy this browser kept.
    const savedOffline = useSandboxFileSaved(url, previewExpired);
    const unavailable = previewExpired && !savedOffline;
    const pageName = preview.title ?? sandboxPreviewPageName(url) ?? t`Index`;
    const kind = preview.kind ?? sandboxPreviewKind(url);
    const autoOpenedRef = useRef(autoOpenedUrls.has(url));

    useEffect(() => {
        if (!streaming || !autoOpen || previewExpired || autoOpenedRef.current || autoOpenedUrls.has(url)) return;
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
    }, [autoOpen, kind, pageName, previewExpired, streaming, url]);

    const openOffline = async () => {
        if (isEmbedded() && sandboxPreviewOpensInPane(kind)) {
            requestHostOpenMediaViewer(url, pageName, true);
            return;
        }
        await downloadSandboxPreview(url, pageName);
    };

    const openPreview = () => {
        if (isOpeningPreview || isDownloading || unavailable) return;
        setIsOpeningPreview(true);
        void fetchSandboxPreviewLiveness(url)
            .then(async (status) => {
                if (status === 'expired') {
                    setClickedExpired(true);
                    const record = await getSandboxFile(url).catch(() => null);
                    if (record?.size !== null && record?.size !== undefined) await openOffline();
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
        if (isOpeningPreview || isDownloading || unavailable) return;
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
            expired={unavailable}
            busy={isOpeningPreview}
            downloading={isDownloading}
            onClick={openPreview}
            onDownload={downloadPreview}
        />
    );
});
