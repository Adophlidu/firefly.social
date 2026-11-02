'use client';

import type { ChatHistoryFilesProps } from '@dimensiondev/ui/ChatHistoryDrawer';
import type { ChatHistoryFile, ChatHistoryFileAction } from '@dimensiondev/ui/ChatHistoryFileRow';
import { useEffect, useMemo, useState } from 'react';

import {
    fetchSandboxFileContent,
    listSandboxFiles,
    probeSandboxPreview,
    readSandboxFileContent,
    type SandboxFileRecord,
    saveBlobAs,
    saveSandboxFileContent,
    subscribeSandboxFiles,
} from '#/sandboxFiles.js';
import {
    sandboxPreviewFileName,
    type SandboxPreviewKind,
    sandboxPreviewOpensInPane,
    sandboxPreviewPageName,
} from '#/sandboxPreview.js';

export interface ChatHistoryFilePreviewTarget {
    url: string;
    title: string;
    kind: SandboxPreviewKind;
    /** Render the copy saved in this browser instead of the sandbox page. */
    offline: boolean;
}

interface UseChatHistoryFilesOptions {
    open: boolean;
    /** Thread titles by session id, for the row subtitle. */
    sessionTitles?: ReadonlyMap<string, string | null>;
    onLocate: (file: ChatHistoryFile) => void;
    /** Opens the in-app viewer; omit where there is none (pages then open in a new tab). */
    onOpenPreview?: (target: ChatHistoryFilePreviewTarget) => void;
}

// Sandboxes do not come back once stopped, so an expired answer is final for the page's life.
const expiredUrls = new Set<string>();
// A live answer is reused briefly, so reopening the drawer does not probe every file again.
const LIVE_PROBE_TTL_MS = 60_000;
const probes = new Map<string, { at: number; result: Promise<boolean> }>();

function isExpired(url: string): Promise<boolean> {
    if (expiredUrls.has(url)) return Promise.resolve(true);
    const cached = probes.get(url);
    if (cached && Date.now() - cached.at < LIVE_PROBE_TTL_MS) return cached.result;
    const result = probeSandboxPreview(url)
        .catch(() => 'live' as const)
        .then((status) => {
            if (status === 'expired') expiredUrls.add(url);
            return status === 'expired';
        });
    probes.set(url, { at: Date.now(), result });
    return result;
}

function displayTitle(record: SandboxFileRecord): string {
    return record.title ?? sandboxPreviewPageName(record.url) ?? 'index.html';
}

function openBlobInNewTab(blob: Blob, type: string) {
    const objectUrl = URL.createObjectURL(new Blob([blob], { type }));
    window.open(objectUrl, '_blank', 'noopener,noreferrer');
    // The new tab has loaded the bytes long before this fires.
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}

/** State and actions for the History drawer's Files tab, read from this browser's saved sandbox files. */
export function useChatHistoryFiles({
    open,
    sessionTitles,
    onLocate,
    onOpenPreview,
}: UseChatHistoryFilesOptions): ChatHistoryFilesProps {
    const [records, setRecords] = useState<SandboxFileRecord[] | undefined>();
    const [expired, setExpired] = useState<ReadonlySet<string>>(() => new Set(expiredUrls));
    const [busy, setBusy] = useState<{ url: string; action: ChatHistoryFileAction } | null>(null);

    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        const load = () => {
            void listSandboxFiles()
                .then((next) => {
                    if (!cancelled) setRecords(next);
                })
                .catch(() => {
                    // IndexedDB blocked (private mode, disabled site data): nothing was ever saved.
                    if (!cancelled) setRecords([]);
                });
        };
        load();
        const unsubscribe = subscribeSandboxFiles(load);
        return () => {
            cancelled = true;
            unsubscribe();
        };
    }, [open]);

    // Files without a saved copy are only usable while their sandbox runs; find out which still do.
    useEffect(() => {
        if (!open || !records) return;
        let cancelled = false;
        const now = Date.now();
        for (const record of records) {
            if (record.size !== null || expiredUrls.has(record.url)) continue;
            if (record.expiresAt !== null && record.expiresAt <= now) {
                expiredUrls.add(record.url);
                continue;
            }
            void isExpired(record.url).then((gone) => {
                if (gone && !cancelled) setExpired(new Set(expiredUrls));
            });
        }

        setExpired(new Set(expiredUrls));
        return () => {
            cancelled = true;
        };
    }, [open, records]);

    const items = useMemo<ChatHistoryFile[] | undefined>(
        () =>
            records?.map((record) => ({
                url: record.url,
                sessionId: record.sessionId,
                title: displayTitle(record),
                sessionTitle: sessionTitles?.get(record.sessionId) ?? null,
                createdAt: new Date(record.createdAt).toISOString(),
                status: record.size !== null ? 'offline' : expired.has(record.url) ? 'expired' : 'live',
            })),
        [records, expired, sessionTitles],
    );

    const recordFor = (file: ChatHistoryFile) => records?.find((record) => record.url === file.url);

    const markExpired = (url: string) => {
        expiredUrls.add(url);
        setExpired(new Set(expiredUrls));
    };

    const run = (file: ChatHistoryFile, action: ChatHistoryFileAction, task: () => Promise<void>) => {
        if (busy) return;
        setBusy({ url: file.url, action });
        void task()
            .catch(() => {
                // The row stays as it was; the user can try again.
            })
            .finally(() => setBusy(null));
    };

    const onPreview = (file: ChatHistoryFile) => {
        const record = recordFor(file);
        if (!record) return;
        run(file, 'preview', async () => {
            const gone = await isExpired(record.url);
            if (gone && record.size === null) {
                markExpired(record.url);
                return;
            }

            if (!gone) {
                if (onOpenPreview && sandboxPreviewOpensInPane(record.kind)) {
                    onOpenPreview({ url: record.url, title: file.title, kind: record.kind, offline: false });
                } else {
                    window.open(record.url, '_blank', 'noopener,noreferrer');
                }
                return;
            }

            if (onOpenPreview && sandboxPreviewOpensInPane(record.kind)) {
                onOpenPreview({ url: record.url, title: file.title, kind: record.kind, offline: true });
                return;
            }
            const saved = await readSandboxFileContent(record.url);
            if (!saved) return;
            // Only a PDF is safe to open as a top-level document on this origin; anything else downloads.
            if (record.kind === 'pdf') openBlobInNewTab(saved, 'application/pdf');
            else saveBlobAs(saved, sandboxPreviewFileName(record.url, file.title));
        });
    };

    const onDownload = (file: ChatHistoryFile) => {
        const record = recordFor(file);
        if (!record) return;
        run(file, 'download', async () => {
            const fileName = sandboxPreviewFileName(record.url, file.title);
            const saved = record.size !== null ? await readSandboxFileContent(record.url) : null;
            if (saved) {
                saveBlobAs(saved, fileName);
                return;
            }

            const fresh = await fetchSandboxFileContent(record.url);
            if (!fresh) {
                markExpired(record.url);
                return;
            }
            saveBlobAs(fresh, fileName);
            void saveSandboxFileContent(record.url, fresh).catch(() => undefined);
        });
    };

    return { items, busy, onLocate, onPreview, onDownload };
}
