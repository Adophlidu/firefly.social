'use client';

import { memo } from 'react';

import { MediaViewerMarkdown } from '#/components/MediaViewerMarkdown.js';
import { mediaViewerDocumentKind, mediaViewerProxyUrl } from '#/helpers/mediaViewerDocumentKind.js';

const HTML_SANDBOX = 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms';

interface MediaViewerFrameProps {
    url: string;
    title: string;
    refreshKey: number;
}

export const MediaViewerFrame = memo(function MediaViewerFrame({ url, title, refreshKey }: MediaViewerFrameProps) {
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
            // Chrome's PDF viewer does not run inside a sandboxed iframe.
            sandbox={kind === 'html' ? HTML_SANDBOX : undefined}
        />
    );
});
