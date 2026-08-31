export type MediaViewerDocumentKind = 'html' | 'pdf' | 'markdown' | 'external';

/** Classify a preview URL by pathname so the pane can pick a renderer. */
export function mediaViewerDocumentKind(url: string): MediaViewerDocumentKind {
    try {
        const segment = (new URL(url).pathname.replace(/\/+$/, '').split('/').pop() ?? '').toLowerCase();
        if (!segment?.includes('.')) return 'html';
        if (segment.endsWith('.pdf')) return 'pdf';
        if (segment.endsWith('.md') || segment.endsWith('.markdown')) return 'markdown';
        if (segment.endsWith('.html') || segment.endsWith('.htm')) return 'html';
        return 'external';
    } catch {
        return 'html';
    }
}

export function mediaViewerProxyUrl(url: string, mode: 'download' | 'inline'): string {
    const params = new URLSearchParams({ url });
    params.set(mode, '1');
    return `/chat-iframe/api/sandbox-preview?${params}`;
}
