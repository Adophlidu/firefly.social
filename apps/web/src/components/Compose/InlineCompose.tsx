'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { FaceSmileIcon } from '@dimensiondev/icons/FaceSmileIcon';
import { GifIcon } from '@dimensiondev/icons/GifIcon';
import { ImageIcon } from '@dimensiondev/icons/ImageIcon';
import { SendIcon } from '@dimensiondev/icons/SendIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { LexicalComposer } from '@lexical/react/LexicalComposer.js';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext.js';
import { Trans } from '@lingui/react/macro';
import { RouterProvider } from '@tanstack/react-router';
import { $getRoot } from 'lexical';
import { memo, type ReactNode, useCallback, useEffect, useId, useMemo, useState } from 'react';

import { applyComposeOpenProps } from '#/components/Compose/applyComposeOpenProps.js';
import { composerConfig } from '#/components/Compose/composerConfig.js';
import { useSetEditorContent } from '#/components/Compose/hooks/useSetEditorContent.js';
import { InlineComposeAvatar } from '#/components/Compose/InlineComposeAvatar.js';
import { createInlineComposeRouter } from '#/components/Compose/InlineComposeRouter.js';
import { ComposeModalContext } from '#/modals/ComposeModal/context.js';
import type { ComposeModalOpenProps } from '#/modals/ComposeModal/types.js';
import { useComposeScheduleStateStore } from '#/store/useComposeScheduleStore.js';
import {
    parkComposeSession,
    releaseComposeSession,
    restoreComposeSession,
    takeOverComposeSession,
    useComposeSessionStore,
} from '#/store/useComposeSessionStore.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

export interface InlineComposeProps {
    /** Signed-out viewers get nothing, or the idle composer when `onRequireLogin` is set. */
    isLogin: boolean;
    onRequireLogin?: () => void;
    /** The compose payload, resolved when the composer is activated; null cancels the activation. */
    resolveOpenProps?: () => ComposeModalOpenProps | null | Promise<ComposeModalOpenProps | null>;
    /** The idle prompt; match the editor's own placeholder for the payload. */
    placeholder: ReactNode;
    className?: string;
}

const DEFAULT_OPEN_PROPS: ComposeModalOpenProps = { type: 'compose' };

/**
 * A composer embedded at the top of a timeline. It has every compose modal
 * feature except drafts. The compose stores are singletons, so the composer
 * edits only while it owns them (`useComposeSessionStore`); the compose
 * modal opening on top parks its content and hands it back on close.
 */
export const InlineCompose = memo(function InlineCompose(props: InlineComposeProps) {
    if (!props.isLogin && !props.onRequireLogin) return null;
    return (
        <LexicalComposer initialConfig={composerConfig}>
            <InlineComposeUI {...props} />
        </LexicalComposer>
    );
});

function InlineComposeUI({ isLogin, onRequireLogin, resolveOpenProps, placeholder, className }: InlineComposeProps) {
    const owner = `inline:${useId()}`;
    const active = useComposeSessionStore((state) => state.owner === owner);
    const [router] = useState(createInlineComposeRouter);
    const [editor] = useLexicalComposerContext();
    const setEditorContent = useSetEditorContent();

    const focusEditor = useCallback(() => {
        const unregister = editor.registerRootListener((root) => {
            if (!root) return;
            editor.focus();
            queueMicrotask(unregister);
        });
    }, [editor]);

    const [{ loading }, activate] = useAsyncFn(async () => {
        if (!isLogin) {
            onRequireLogin?.();
            return;
        }
        if (restoreComposeSession(owner)) {
            focusEditor();
            return;
        }
        const openProps = resolveOpenProps ? await resolveOpenProps() : DEFAULT_OPEN_PROPS;
        if (!openProps) return;

        takeOverComposeSession(owner);
        applyComposeOpenProps(openProps);
        editor.update(() => $getRoot().clear());
        if (openProps.chars) setEditorContent(openProps.chars);
        router.navigate({ to: '/' });
        focusEditor();
    }, [isLogin, onRequireLogin, owner, resolveOpenProps, editor, setEditorContent, router, focusEditor]);

    const onSent = useCallback(() => {
        useComposeStateStore.getState().clear();
        useComposeScheduleStateStore.getState().resetScheduleState();
        editor.update(() => $getRoot().clear());
        releaseComposeSession(owner);
    }, [editor, owner]);

    // Pages kept alive by cacheComponents run effect cleanups when hidden: park the
    // unsent content then, and take it back when the page shows again.
    useEffect(() => {
        if (useComposeSessionStore.getState().owner === null) restoreComposeSession(owner);
        return () => parkComposeSession(owner);
    }, [owner]);

    const context = useMemo(() => ({ variant: 'inline' as const, onClose: () => {}, onSent }), [onSent]);

    return (
        <div className={cn('border-b border-line px-4 py-3', className)}>
            {active ? (
                <ComposeModalContext.Provider value={context}>
                    <RouterProvider router={router} />
                </ComposeModalContext.Provider>
            ) : (
                <button
                    type="button"
                    className="flex w-full gap-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                    disabled={loading}
                    onClick={activate}
                >
                    <InlineComposeAvatar />
                    <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate pt-2 text-[16px] leading-6 text-secondary">{placeholder}</span>
                        <span className="mt-6 flex items-center justify-between" aria-hidden>
                            <span className="flex items-center gap-x-4 text-main">
                                <ImageIcon className="size-5" />
                                <GifIcon className="size-5" />
                                <FaceSmileIcon className="size-5" />
                            </span>
                            <span className="flex min-w-[100px] items-center justify-center gap-1 rounded-full bg-black px-1 py-2 text-medium font-bold leading-[18px] text-white opacity-50 dark:bg-white dark:text-black">
                                {loading ? (
                                    <LoadingIcon size="sm" />
                                ) : (
                                    <SendIcon width={18} height={18} className="mr-1" />
                                )}
                                <Trans>Send</Trans>
                            </span>
                        </span>
                    </span>
                </button>
            )}
        </div>
    );
}
