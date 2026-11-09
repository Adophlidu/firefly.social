'use client';

import type { ChatFilePreviewKind } from '@dimensiondev/ui/chatFilePreview';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Markdown } from '@dimensiondev/ui/Markdown';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';

import { MEDIA_VIEWER_HTML_SANDBOX } from '#/helpers/mediaViewerDocumentKind.js';

// The PDF spec allows junk before the header, and readers accept it within the first 1 KB.
const PDF_HEADER_WINDOW = 1024;

type LoadState =
    | { status: 'loading' }
    | { status: 'pdf'; objectUrl: string }
    | { status: 'text'; source: string }
    | { status: 'error' };

function hasPdfHeader(bytes: Uint8Array): boolean {
    const head = new TextDecoder('latin1').decode(bytes.subarray(0, PDF_HEADER_WINDOW));
    return head.includes('%PDF-');
}

interface MediaViewerFileProps {
    url: string;
    title: string;
    kind: ChatFilePreviewKind;
}

/**
 * Renders a file the user attached in chat. The attachment's own MIME type is never trusted:
 * a PDF is re-wrapped as application/pdf only after its header checks out, and markdown and
 * text are read as strings, so no attachment can load as an HTML document on this origin.
 * HTML goes into an opaque-origin `srcdoc` frame that can run scripts and nothing else.
 */
export const MediaViewerFile = memo(function MediaViewerFile({ url, title, kind }: MediaViewerFileProps) {
    const [state, setState] = useState<LoadState>({ status: 'loading' });

    useEffect(() => {
        if (kind === 'image') return;
        const controller = new AbortController();
        let objectUrl: string | null = null;
        setState({ status: 'loading' });
        void fetch(url, { signal: controller.signal })
            .then(async (response) => {
                const blob = await response.blob();
                if (controller.signal.aborted) return;
                if (kind !== 'pdf') {
                    setState({ status: 'text', source: await blob.text() });
                    return;
                }
                const bytes = new Uint8Array(await blob.arrayBuffer());
                if (controller.signal.aborted) return;
                if (!hasPdfHeader(bytes)) {
                    setState({ status: 'error' });
                    return;
                }
                objectUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
                setState({ status: 'pdf', objectUrl });
            })
            .catch(() => {
                // The chat iframe revokes its blob URLs when the session unmounts.
                if (!controller.signal.aborted) setState({ status: 'error' });
            });
        return () => {
            controller.abort();
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [url, kind]);

    if (kind === 'image') {
        return (
            // Blob URLs cannot go through next/image; an <img> never runs script, SVG included.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={title} className="size-full bg-primaryBottom object-contain" />
        );
    }

    if (state.status === 'pdf') {
        // Not sandboxed: Chrome's PDF viewer does not run in a sandboxed iframe. The blob is our
        // own application/pdf copy of verified PDF bytes, so it cannot render as a page.
        return <iframe title={title} src={state.objectUrl} className="size-full border-0" />;
    }

    if (state.status === 'text' && kind === 'html') {
        return (
            <iframe
                title={title}
                srcDoc={state.source}
                sandbox={MEDIA_VIEWER_HTML_SANDBOX}
                referrerPolicy="no-referrer"
                className="size-full border-0 bg-white"
            />
        );
    }

    if (state.status === 'text') {
        return (
            <div className="size-full overflow-auto bg-primaryBottom p-4 md:p-6">
                {kind === 'markdown' ? (
                    <Markdown>{state.source}</Markdown>
                ) : (
                    <pre className="whitespace-pre-wrap break-words font-mono text-sm text-main">{state.source}</pre>
                )}
            </div>
        );
    }

    return (
        <div className="flex size-full items-center justify-center gap-2 bg-primaryBottom px-4 text-sm text-second">
            {state.status === 'loading' ? (
                <>
                    <LoadingIcon size="md" />
                    <Trans>Loading preview</Trans>
                </>
            ) : (
                <Trans>Failed to load preview</Trans>
            )}
        </div>
    );
});
