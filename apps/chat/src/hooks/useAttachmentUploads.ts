import type { ComposerAttachmentUpload } from '@dimensiondev/ui/ComposerImageStrip';
import { useCallback, useEffect, useRef, useState } from 'react';

import { type ChatAttachmentDraft, uploadChatAttachment } from '#/lib/chatAttachments.js';

interface AttachmentUploadsOptions {
    isPrivate: boolean;
    onUploaded: (id: string, uploaded: { artifactUrl: string; uploadedArtifactId: string }) => void;
    onFailed: (error: unknown) => void;
}

/** Uploads composer files as they are added. Unmounting aborts what is running; a draft restores and starts it again. */
export function useAttachmentUploads(options: AttachmentUploadsOptions) {
    const [uploads, setUploads] = useState<Readonly<Record<string, ComposerAttachmentUpload>>>({});
    const controllersRef = useRef(new Map<string, AbortController>());
    const isMountedRef = useRef(false);
    const optionsRef = useRef(options);
    optionsRef.current = options;

    const setUpload = useCallback((id: string, upload: ComposerAttachmentUpload | null) => {
        setUploads((current) => {
            if (upload) return { ...current, [id]: upload };
            return Object.fromEntries(Object.entries(current).filter(([key]) => key !== id));
        });
    }, []);

    useEffect(() => {
        const controllers = controllersRef.current;
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
            for (const controller of controllers.values()) controller.abort();
            controllers.clear();
        };
    }, []);

    const startUpload = useCallback(
        (file: ChatAttachmentDraft) => {
            if (file.artifactUrl || controllersRef.current.has(file.id) || !isMountedRef.current) return;
            const controller = new AbortController();
            controllersRef.current.set(file.id, controller);
            setUpload(file.id, { status: 'uploading', progress: null });
            uploadChatAttachment(file, {
                isPrivate: optionsRef.current.isPrivate,
                signal: controller.signal,
                onUploadChange: (upload) => setUpload(file.id, upload),
            }).then(
                (uploaded) => {
                    controllersRef.current.delete(file.id);
                    setUpload(file.id, null);
                    optionsRef.current.onUploaded(file.id, uploaded);
                },
                (error: unknown) => {
                    if (controller.signal.aborted) return;
                    controllersRef.current.delete(file.id);
                    setUpload(file.id, { status: 'failed' });
                    optionsRef.current.onFailed(error);
                },
            );
        },
        [setUpload],
    );

    const cancelUpload = useCallback(
        (id: string) => {
            controllersRef.current.get(id)?.abort();
            controllersRef.current.delete(id);
            setUpload(id, null);
        },
        [setUpload],
    );

    return { uploads, startUpload, cancelUpload };
}
