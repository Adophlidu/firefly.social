'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Markdown } from '@dimensiondev/ui/Markdown';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';

import { mediaViewerProxyUrl } from '#/helpers/mediaViewerDocumentKind.js';

type LoadState =
    | { status: 'loading' }
    | { status: 'ready'; source: string }
    | { status: 'expired' }
    | { status: 'error' };

interface MediaViewerMarkdownProps {
    url: string;
    refreshKey: number;
}

export const MediaViewerMarkdown = memo(function MediaViewerMarkdown({ url, refreshKey }: MediaViewerMarkdownProps) {
    const [state, setState] = useState<LoadState>({ status: 'loading' });

    useEffect(() => {
        const controller = new AbortController();
        setState({ status: 'loading' });
        void fetch(mediaViewerProxyUrl(url, 'download'), { signal: controller.signal })
            .then(async (response) => {
                if (response.status === 410) {
                    setState({ status: 'expired' });
                    return;
                }
                if (!response.ok) {
                    setState({ status: 'error' });
                    return;
                }
                setState({ status: 'ready', source: await response.text() });
            })
            .catch(() => {
                if (controller.signal.aborted) return;
                setState({ status: 'error' });
            });
        return () => controller.abort();
    }, [url, refreshKey]);

    if (state.status === 'ready') {
        return (
            <div className="size-full overflow-auto bg-primaryBottom p-4 md:p-6">
                <Markdown>{state.source}</Markdown>
            </div>
        );
    }

    return (
        <div className="flex size-full items-center justify-center gap-2 bg-primaryBottom px-4 text-sm text-second">
            {state.status === 'loading' ? <LoadingIcon size="md" /> : null}
            {state.status === 'loading' ? <Trans>Loading preview</Trans> : null}
            {state.status === 'expired' ? <Trans>This preview has expired</Trans> : null}
            {state.status === 'error' ? <Trans>Failed to load preview</Trans> : null}
        </div>
    );
});
