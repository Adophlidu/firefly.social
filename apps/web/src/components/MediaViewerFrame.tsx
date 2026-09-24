'use client';

import { isAllowedSandboxPreviewUrl } from '@dimensiondev/ui/sandboxPreview';
import { memo } from 'react';

import { MediaViewerMarkdown } from '#/components/MediaViewerMarkdown.js';
import { mediaViewerDocumentKind, mediaViewerProxyUrl } from '#/helpers/mediaViewerDocumentKind.js';

// No `allow-same-origin`: the framed page is a cross-origin sandbox preview, and keeping it in an
// opaque origin means a same-origin URL that slipped through could never reach this document.
const FRAME_SANDBOX = 'allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms';

interface MediaViewerFrameProps {
    url: string;
    title: string;
    refreshKey: number;
}

export const MediaViewerFrame = memo(function MediaViewerFrame({ url, title, refreshKey }: MediaViewerFrameProps) {
    // The chat iframe already screens what it sends; this keeps the store from ever framing
    // anything but a sandbox preview page, whatever fills it in future.
    if (!isAllowedSandboxPreviewUrl(url)) return null;

    const kind = mediaViewerDocumentKind(url);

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
            sandbox={kind === 'pdf' ? undefined : FRAME_SANDBOX}
        />
    );
});
