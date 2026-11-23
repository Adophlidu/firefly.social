import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import { useEffect, useRef } from 'react';

import { requestHostRefreshMediaViewer, requestHostSyncMediaViewerEntries } from '#/lib/iframeBridge.js';
import { collectFileWriteSignature, collectSandboxPreviews } from '#/lib/sandboxPreview.js';

const FILE_WRITE_REFRESH_DEBOUNCE_MS = 400;

/** Keeps the host's media viewer in step with the thread's sandbox previews. */
export function useMediaViewerSync(messages: readonly ChatMessage[], embedded: boolean): void {
    const lastSyncedPreviewUrls = useRef('');
    useEffect(() => {
        if (!embedded) return;
        const entries = collectSandboxPreviews(messages).map((preview) => ({
            url: preview.url,
            title: preview.url,
        }));
        const key = entries.map((entry) => entry.url).join('\n');
        if (key === lastSyncedPreviewUrls.current) return;
        lastSyncedPreviewUrls.current = key;
        requestHostSyncMediaViewerEntries(entries);
    }, [messages, embedded]);

    const lastFileWriteSignature = useRef<string | null>(null);
    const fileWriteRefreshTimer = useRef<number | null>(null);
    useEffect(() => {
        if (!embedded) return;
        if (collectSandboxPreviews(messages).length === 0) return;
        const signature = collectFileWriteSignature(messages);
        if (lastFileWriteSignature.current === null) {
            lastFileWriteSignature.current = signature;
            return;
        }
        if (signature === lastFileWriteSignature.current) return;
        lastFileWriteSignature.current = signature;
        // `messages` keeps churning while the turn streams, so this effect
        // re-runs many times per second. Keep the debounced refresh on a ref
        // instead of an effect-cleanup timer: a plain cleanup would cancel the
        // pending refresh on every incidental re-render and the early-return
        // above stops it from ever being rescheduled, so the media viewer
        // would never reload after a live file write.
        if (fileWriteRefreshTimer.current !== null) window.clearTimeout(fileWriteRefreshTimer.current);
        fileWriteRefreshTimer.current = window.setTimeout(() => {
            fileWriteRefreshTimer.current = null;
            requestHostRefreshMediaViewer();
        }, FILE_WRITE_REFRESH_DEBOUNCE_MS);
    }, [messages, embedded]);
    useEffect(
        () => () => {
            if (fileWriteRefreshTimer.current !== null) window.clearTimeout(fileWriteRefreshTimer.current);
        },
        [],
    );
}
