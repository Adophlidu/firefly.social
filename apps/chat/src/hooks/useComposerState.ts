import { type ClientToolInvocation, splitUserMessageText } from '@dimensiondev/ui/userClientTools';
import { useLingui } from '@lingui/react/macro';
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useAttachmentUploads } from '#/hooks/useAttachmentUploads.js';
import { useComposerDraft } from '#/hooks/useComposerDraft.js';
import { useEnqueueSnackbar } from '#/hooks/useEnqueueSnackbar.js';
import { useHostMessage } from '#/hooks/useHostMessage.js';
import { ApiError } from '#/lib/api.js';
import { type ArtifactAttachmentRef, parseArtifactAttachmentRef } from '#/lib/artifactHandoff.js';
import { artifactContentUrl, deleteArtifact, getArtifactBlob } from '#/lib/artifacts.js';
import { type ChatAttachmentDraft, MAX_CHAT_ATTACHMENTS, prepareChatAttachment } from '#/lib/chatAttachments.js';
import { getComposerDraftKey } from '#/lib/composerDraft.js';
import { isHostAttachArtifactMessage } from '#/lib/iframeBridge.js';

interface UseComposerStateOptions {
    /** The route's session id; keys the saved draft. */
    sessionId: string | null;
    /** Read-only and private threads keep no draft. */
    draftEnabled: boolean;
    /** Uploads from a private session stay out of the library. */
    isIncognito: boolean;
    textareaRef: RefObject<HTMLTextAreaElement | null>;
}

/**
 * Everything typed or attached in the composer: text, quote, context card
 * and files, with their uploads and the saved draft.
 */
export function useComposerState({ sessionId, draftEnabled, isIncognito, textareaRef }: UseComposerStateOptions) {
    const { t } = useLingui();
    const enqueueSnackbar = useEnqueueSnackbar();
    const [value, setValue] = useState('');
    const [attachments, setAttachments] = useState<ChatAttachmentDraft[]>([]);
    // The entity card attached from a Firefly detail page, sent as a
    // firefly-ui comment ahead of the typed text.
    const [contextCard, setContextCard] = useState<ClientToolInvocation | null>(null);
    // Text selected in an assistant reply ("Ask Firefly AI"), sent as a quote
    // ahead of the typed question.
    const [quote, setQuote] = useState<string | null>(null);
    // Written synchronously next to every `setAttachments`, so sends read the list without waiting a render.
    const attachmentsRef = useRef(attachments);
    attachmentsRef.current = attachments;
    const createdUrlsRef = useRef(new Set<string>());

    useEffect(
        () => () => {
            for (const url of createdUrlsRef.current) URL.revokeObjectURL(url);
        },
        [],
    );

    const replaceAttachments = useCallback((next: ChatAttachmentDraft[]) => {
        attachmentsRef.current = next;
        setAttachments(next);
    }, []);

    const {
        uploads: attachmentUploads,
        startUpload: startAttachmentUpload,
        cancelUpload: cancelAttachmentUpload,
    } = useAttachmentUploads({
        isPrivate: isIncognito,
        onUploaded: (id, uploaded) => {
            replaceAttachments(
                attachmentsRef.current.map((file) => (file.id === id ? { ...file, ...uploaded } : file)),
            );
        },
        onFailed: (error) => {
            enqueueSnackbar(
                error instanceof ApiError && error.status === 415
                    ? t`This file type isn't supported. Try an image, PDF, Office file, CSV, Markdown, text or JSON.`
                    : t`Could not upload the attached files. Try again.`,
                { variant: 'error' },
            );
        },
    });
    // Kept apart from `attachments`, which is written to IndexedDB, bytes included, on every change.
    const composerAttachments = useMemo(
        () =>
            attachments.map((file) => {
                const upload = attachmentUploads[file.id];
                return upload ? { ...file, upload } : file;
            }),
        [attachments, attachmentUploads],
    );

    useComposerDraft({
        draftKey: getComposerDraftKey(sessionId),
        enabled: draftEnabled,
        textDraft: { text: value, quote, contextCard },
        attachments,
        // Something typed or handed over by the host before the restore wins.
        onRestoreText: (draft) => {
            if (value || quote || contextCard) return;
            setValue(draft.text);
            setQuote(draft.quote);
            setContextCard(draft.contextCard);
        },
        onRestoreAttachments: (files) => {
            if (attachmentsRef.current.length) {
                for (const file of files) URL.revokeObjectURL(file.previewUrl);

                return;
            }

            for (const file of files) createdUrlsRef.current.add(file.previewUrl);

            replaceAttachments(files);
            // Left mid-upload last time.
            for (const file of files) startAttachmentUpload(file);
        },
    });

    const addFiles = useCallback(
        async (incoming: readonly File[]) => {
            for (const file of incoming) {
                if (attachmentsRef.current.length >= MAX_CHAT_ATTACHMENTS) {
                    enqueueSnackbar(t`You can attach up to 10 files.`, { variant: 'info' });
                    break;
                }
                const result = await prepareChatAttachment(file);
                if (!result.ok) {
                    let message = t`Could not attach that file.`;
                    if (result.error.kind === 'empty') message = t`That file is empty.`;
                    else if (result.error.kind === 'too-large') message = t`File is too large. The limit is 25 MB.`;
                    else if (result.error.kind === 'unsupported') {
                        message = t`This file type isn't supported. Try an image, PDF, Office file, CSV, Markdown, text or JSON.`;
                    }
                    enqueueSnackbar(message, { variant: 'error' });
                    continue;
                }
                createdUrlsRef.current.add(result.draft.previewUrl);
                replaceAttachments([...attachmentsRef.current, result.draft]);
                startAttachmentUpload(result.draft);
            }
        },
        [enqueueSnackbar, replaceAttachments, startAttachmentUpload, t],
    );

    const removeAttachment = useCallback(
        (id: string) => {
            const next = attachmentsRef.current.filter((attachment) => attachment.id !== id);
            const removed = attachmentsRef.current.find((attachment) => attachment.id === id);
            if (removed) {
                createdUrlsRef.current.delete(removed.previewUrl);
                URL.revokeObjectURL(removed.previewUrl);
                cancelAttachmentUpload(id);
                // Best effort: a file left behind only shows in the library.
                if (removed.uploadedArtifactId) void deleteArtifact(removed.uploadedArtifactId).catch(() => undefined);
            }
            replaceAttachments(next);
        },
        [cancelAttachmentUpload, replaceAttachments],
    );

    const retryAttachment = useCallback(
        (id: string) => {
            const file = attachmentsRef.current.find((attachment) => attachment.id === id);
            if (file) startAttachmentUpload(file);
        },
        [startAttachmentUpload],
    );

    // A library file (from the Artifacts page or the host's picker): attached as-is, never uploaded again.
    const attachArtifact = useCallback(
        (ref: ArtifactAttachmentRef) => {
            const artifactUrl = artifactContentUrl(ref.artifactId, ref.version);
            if (attachmentsRef.current.some((attachment) => attachment.artifactUrl === artifactUrl)) {
                return Promise.resolve();
            }
            return getArtifactBlob({ artifactId: ref.artifactId, latestVersion: ref.version })
                .then(async (blob) => {
                    if (attachmentsRef.current.length >= MAX_CHAT_ATTACHMENTS) return;
                    const draft: ChatAttachmentDraft = {
                        id: crypto.randomUUID(),
                        filename: ref.filename,
                        mediaType: ref.mediaType,
                        previewUrl: URL.createObjectURL(new Blob([blob], { type: ref.mediaType })),
                        bytes: new Uint8Array(await blob.arrayBuffer()),
                        size: blob.size,
                        artifactUrl,
                    };
                    createdUrlsRef.current.add(draft.previewUrl);
                    replaceAttachments([...attachmentsRef.current, draft]);
                    textareaRef.current?.focus();
                })
                .catch(() => {
                    enqueueSnackbar(t`Could not attach that file.`, { variant: 'error' });
                });
        },
        [enqueueSnackbar, replaceAttachments, t, textareaRef],
    );

    // The host's file picker over this thread: the pick lands in the composer like a file from disk.
    useHostMessage(isHostAttachArtifactMessage, (data) => {
        const artifact = parseArtifactAttachmentRef(data.artifact);
        if (!artifact) return;
        if (attachmentsRef.current.length >= MAX_CHAT_ATTACHMENTS) {
            enqueueSnackbar(t`You can attach up to 10 files.`, { variant: 'error' });
            return;
        }
        void attachArtifact(artifact);
    });

    // "Ask Firefly AI" on a selection in a reply: quote it and put the caret after any draft.
    const askSelection = useCallback(
        (text: string) => {
            setQuote(text);
            // Focus once the quote has rendered.
            requestAnimationFrame(() => {
                const textarea = textareaRef.current;
                if (!textarea) return;
                textarea.focus();
                textarea.setSelectionRange(textarea.value.length, textarea.value.length);
            });
        },
        [textareaRef],
    );

    const clear = () => {
        setValue('');
        setContextCard(null);
        setQuote(null);
        replaceAttachments([]);
    };

    // A send that failed puts its message and files back.
    const restore = useCallback(
        (text: string, files: readonly ChatAttachmentDraft[]) => {
            const restored = splitUserMessageText(text);
            setValue(restored.text);
            setContextCard(restored.invocation);
            setQuote(restored.quote);
            replaceAttachments([...files]);
        },
        [replaceAttachments],
    );

    return {
        value,
        setValue,
        quote,
        setQuote,
        contextCard,
        setContextCard,
        attachments,
        /** The latest list, readable inside callbacks before the next render. */
        attachmentsRef,
        /** `attachments` with their upload progress, for display. */
        composerAttachments,
        addFiles,
        removeAttachment,
        retryAttachment,
        attachArtifact,
        askSelection,
        clear,
        restore,
    };
}
