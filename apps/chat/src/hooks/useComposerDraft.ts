'use client';

import { useEffect, useRef } from 'react';

import type { ChatAttachmentDraft } from '#/lib/chatAttachments.js';
import {
    type ComposerTextDraft,
    readComposerAttachments,
    readComposerTextDraft,
    restoreChatAttachment,
    writeComposerAttachments,
    writeComposerTextDraft,
} from '#/lib/composerDraft.js';

const TEXT_WRITE_DEBOUNCE_MS = 300;

interface UseComposerDraftOptions {
    draftKey: string;
    /** Read-only threads have no composer to restore into. */
    enabled: boolean;
    textDraft: ComposerTextDraft;
    attachments: readonly ChatAttachmentDraft[];
    onRestoreText: (draft: ComposerTextDraft) => void;
    onRestoreAttachments: (files: ChatAttachmentDraft[]) => void;
}

/** Keeps the unsent composer (text in localStorage, files in IndexedDB) across reloads. */
export function useComposerDraft({
    draftKey,
    enabled,
    textDraft,
    attachments,
    onRestoreText,
    onRestoreAttachments,
}: UseComposerDraftOptions) {
    const callbacksRef = useRef({ onRestoreText, onRestoreAttachments });
    callbacksRef.current = { onRestoreText, onRestoreAttachments };
    const textDraftRef = useRef(textDraft);
    textDraftRef.current = textDraft;
    const attachmentsRef = useRef(attachments);
    attachmentsRef.current = attachments;
    // Writing before the async restore lands would wipe the stored files.
    const attachmentsReadyRef = useRef(false);

    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;

        const storedText = readComposerTextDraft(draftKey);
        if (storedText) callbacksRef.current.onRestoreText(storedText);

        void readComposerAttachments(draftKey).then((stored) => {
            if (cancelled) return;
            attachmentsReadyRef.current = true;
            if (stored.length) callbacksRef.current.onRestoreAttachments(stored.map(restoreChatAttachment));
            // Files picked while the read was in flight have not been saved yet.
            else if (attachmentsRef.current.length) void writeComposerAttachments(draftKey, attachmentsRef.current);
        });

        return () => {
            cancelled = true;
            attachmentsReadyRef.current = false;
        };
    }, [draftKey, enabled]);

    const { text, quote, contextCard } = textDraft;
    useEffect(() => {
        if (!enabled) return;
        // The restore above re-renders before this fires, so the empty first render never lands.
        const timer = window.setTimeout(
            () => writeComposerTextDraft(draftKey, { text, quote, contextCard }),
            TEXT_WRITE_DEBOUNCE_MS,
        );
        return () => window.clearTimeout(timer);
    }, [draftKey, enabled, text, quote, contextCard]);

    // A reload inside the debounce window would drop the last keystrokes.
    useEffect(() => {
        if (!enabled) return;
        const flush = () => writeComposerTextDraft(draftKey, textDraftRef.current);
        window.addEventListener('pagehide', flush);
        return () => window.removeEventListener('pagehide', flush);
    }, [draftKey, enabled]);

    useEffect(() => {
        if (!enabled || !attachmentsReadyRef.current) return;
        void writeComposerAttachments(draftKey, attachments);
    }, [draftKey, enabled, attachments]);
}
