'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Markdown } from '@dimensiondev/ui/Markdown';
import { getSandboxFile, readSandboxFileContent } from '@dimensiondev/ui/sandboxFiles';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';

import { MEDIA_VIEWER_FRAME_SANDBOX } from '#/helpers/mediaViewerDocumentKind.js';

// The PDF spec allows junk before the header, and readers accept it within the first 1 KB.
const PDF_HEADER_WINDOW = 1024;

type LoadState =
    | { status: 'loading' }
    | { status: 'html'; source: string }
    | { status: 'markdown'; source: string }
    | { status: 'pdf'; objectUrl: string }
    | { status: 'missing' };

interface MediaViewerOfflineFileProps {
    url: string;
    title: string;
}

/**
 * Renders the copy of a sandbox file saved in this browser once its sandbox has stopped. HTML goes
 * into an opaque-origin `srcdoc` frame (same sandbox as the live page), a PDF is re-wrapped only
 * after its header checks out, and markdown is parsed as text. Pages that load other sandbox
 * assets show without them.
 */
export const MediaViewerOfflineFile = memo(function MediaViewerOfflineFile({
    url,
    title,
}: MediaViewerOfflineFileProps) {
    const [state, setState] = useState<LoadState>({ status: 'loading' });

    useEffect(() => {
        let cancelled = false;
        let objectUrl: string | null = null;
        setState({ status: 'loading' });
        void (async () => {
            // Render by the kind the file was recorded with, the same one that chose to open it here.
            const [record, blob] = await Promise.all([getSandboxFile(url), readSandboxFileContent(url)]);
            if (cancelled) return;
            const kind = record?.kind;
            if (!blob || !kind || kind === 'external') {
                setState({ status: 'missing' });
                return;
            }
            if (kind !== 'pdf') {
                const source = await blob.text();
                if (!cancelled) setState({ status: kind, source });
                return;
            }
            const bytes = new Uint8Array(await blob.arrayBuffer());
            if (cancelled) return;
            const head = new TextDecoder('latin1').decode(bytes.subarray(0, PDF_HEADER_WINDOW));
            if (!head.includes('%PDF-')) {
                setState({ status: 'missing' });
                return;
            }
            objectUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
            setState({ status: 'pdf', objectUrl });
        })().catch(() => {
            if (!cancelled) setState({ status: 'missing' });
        });
        return () => {
            cancelled = true;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [url]);

    if (state.status === 'html') {
        return (
            <iframe
                title={title}
                srcDoc={state.source}
                className="size-full border-0"
                sandbox={MEDIA_VIEWER_FRAME_SANDBOX}
                referrerPolicy="no-referrer"
            />
        );
    }

    if (state.status === 'pdf') {
        // Not sandboxed: Chrome's PDF viewer does not run in a sandboxed iframe. The blob holds
        // verified PDF bytes typed application/pdf, so it cannot render as a page.
        return <iframe title={title} src={state.objectUrl} className="size-full border-0" />;
    }

    if (state.status === 'markdown') {
        return (
            <div className="size-full overflow-auto bg-primaryBottom p-4 md:p-6">
                <Markdown>{state.source}</Markdown>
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
                <Trans>This preview has expired</Trans>
            )}
        </div>
    );
});
