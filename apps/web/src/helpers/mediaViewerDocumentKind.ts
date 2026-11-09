import { sandboxPreviewProxyUrl } from '@dimensiondev/ui/sandboxFiles';

export type MediaViewerDocumentKind = 'html' | 'pdf' | 'markdown' | 'external';

// No `allow-same-origin` on either: the frame stays an opaque origin and cannot reach the host document.
// A library HTML file only runs its own scripts. A live sandbox page may open a link, and that window stays sandboxed.
export const MEDIA_VIEWER_HTML_SANDBOX = 'allow-scripts';
export const MEDIA_VIEWER_FRAME_SANDBOX = 'allow-scripts allow-popups';

/**
 * Classify a preview URL by pathname so the pane can pick a renderer. Anything that is not a
 * web URL is `external`: it never becomes an iframe `src`, so a `javascript:` or `data:` value
 * cannot run in the host document.
 */
export function mediaViewerDocumentKind(url: string): MediaViewerDocumentKind {
    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        return 'external';
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return 'external';

    const segment = (parsed.pathname.replace(/\/+$/, '').split('/').pop() ?? '').toLowerCase();
    if (!segment.includes('.')) return 'html';
    if (segment.endsWith('.pdf')) return 'pdf';
    if (segment.endsWith('.md') || segment.endsWith('.markdown')) return 'markdown';
    if (segment.endsWith('.html') || segment.endsWith('.htm')) return 'html';
    return 'external';
}

export function mediaViewerProxyUrl(url: string, mode: 'download' | 'inline'): string {
    return sandboxPreviewProxyUrl(url, mode);
}
