import { fetchSandboxFileContent, recordSandboxFile, saveSandboxFileContent } from '@dimensiondev/ui/sandboxFiles';
import { useEffect, useRef } from 'react';

import { collectFileWriteSignature, collectSandboxPreviews, sandboxPreviewKind } from '#/lib/sandboxPreview.js';

type ThreadMessages = Parameters<typeof collectSandboxPreviews>[0];

/**
 * Keeps a copy of every file this thread's sandbox previews point at in the browser, so the
 * History Files tab can still open it after the sandbox stops. Runs once a turn settles, and
 * again after the agent writes files, while the sandbox still serves them.
 */
export function useSandboxFileCapture(sessionId: string | null, messages: ThreadMessages, isBusy: boolean) {
    // url -> file-write signature the copy was taken at, for this mount.
    const captured = useRef(new Map<string, string>());

    useEffect(() => {
        if (!sessionId || isBusy) return;
        const previews = collectSandboxPreviews(messages);
        if (previews.length === 0) return;
        const signature = collectFileWriteSignature(messages);

        for (const preview of previews) {
            const previous = captured.current.get(preview.url);
            if (previous === signature) continue;
            captured.current.set(preview.url, signature);
            void (async () => {
                const record = await recordSandboxFile({
                    url: preview.url,
                    sessionId,
                    title: preview.title ?? null,
                    kind: preview.kind ?? sandboxPreviewKind(preview.url),
                    expiresAt: preview.expiresAt,
                });
                // A copy saved by an earlier visit stays unless the agent has written since.
                if (record.size !== null && previous === undefined) return;
                if (record.expiresAt !== null && record.expiresAt <= Date.now()) return;
                const content = await fetchSandboxFileContent(preview.url);
                if (content) await saveSandboxFileContent(preview.url, content);
            })().catch(() => {
                // Blocked storage, an oversized file or a stopped sandbox: the file just has no offline copy.
            });
        }
    }, [sessionId, messages, isBusy]);
}
