'use client';

import { type ChatFilePreviewKind, isAllowedChatFileUrl } from '@dimensiondev/ui/chatFilePreview';
import { isAllowedSandboxPreviewUrl } from '@dimensiondev/ui/sandboxPreview';
import { memo } from 'react';

import { MediaViewerFile } from '#/components/MediaViewerFile.js';
import { MediaViewerMarkdown } from '#/components/MediaViewerMarkdown.js';
import { MediaViewerOfflineFile } from '#/components/MediaViewerOfflineFile.js';
import {
    MEDIA_VIEWER_FRAME_SANDBOX,
    mediaViewerDocumentKind,
    mediaViewerProxyUrl,
} from '#/helpers/mediaViewerDocumentKind.js';

interface MediaViewerFrameProps {
    url: string;
    title: string;
    fileKind?: ChatFilePreviewKind;
    /** Show the copy saved in this browser; the sandbox has stopped. */
    offline?: boolean;
    refreshKey: number;
}

export const MediaViewerFrame = memo(function MediaViewerFrame({
    url,
    title,
    fileKind,
    offline = false,
    refreshKey,
}: MediaViewerFrameProps) {
    // A chat attachment is never framed as a page, only rendered by its checked kind.
    if (fileKind) {
        if (!isAllowedChatFileUrl(url, window.location.origin)) return null;
        return <MediaViewerFile url={url} title={title} kind={fileKind} />;
    }

    // The chat iframe already screens what it sends; this keeps the store from ever framing
    // anything but a sandbox preview page, whatever fills it in future.
    if (!isAllowedSandboxPreviewUrl(url)) return null;

    const kind = mediaViewerDocumentKind(url);

    if (offline) return <MediaViewerOfflineFile url={url} title={title} />;

    if (kind === 'markdown') {
        return <MediaViewerMarkdown url={url} refreshKey={refreshKey} />;
    }

    const src = kind === 'pdf' ? mediaViewerProxyUrl(url, 'inline') : url;
    return (
        <iframe
            key={`${src}:${refreshKey}`}
            title={title}
            src={src}
            className="size-full border-0"
            // Chrome's PDF viewer does not run inside a sandboxed iframe; the PDF is served by the
            // same-origin proxy, so it has no scripts to contain either.
            sandbox={kind === 'pdf' ? undefined : MEDIA_VIEWER_FRAME_SANDBOX}
        />
    );
});
