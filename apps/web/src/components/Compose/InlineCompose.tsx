'use client';

import { cn } from '@dimensiondev/utils/cn';
import { LexicalComposer } from '@lexical/react/LexicalComposer.js';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext.js';
import { RouterProvider } from '@tanstack/react-router';
import { $getRoot } from 'lexical';
import {
    type FocusEvent,
    memo,
    type MouseEvent,
    type ReactNode,
    type SyntheticEvent,
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import { applyComposeOpenProps } from '#/components/Compose/applyComposeOpenProps.js';
import { composerConfig } from '#/components/Compose/composerConfig.js';
import { useSetEditorContent } from '#/components/Compose/hooks/useSetEditorContent.js';
import { InlineComposeAvatar } from '#/components/Compose/InlineComposeAvatar.js';
import { INLINE_COMPOSE_ACTIONS_ATTRIBUTE } from '#/components/Compose/InlineComposeBody.js';
import { createInlineComposeRouter } from '#/components/Compose/InlineComposeRouter.js';
import { ComposeModalContext } from '#/modals/ComposeModal/context.js';
import type { ComposeModalOpenProps } from '#/modals/ComposeModal/types.js';
import { useComposeScheduleStateStore } from '#/store/useComposeScheduleStore.js';
import {
    COMPOSE_MODAL_OWNER,
    parkComposeSession,
    releaseComposeSession,
    restoreComposeSession,
    takeOverComposeSession,
    useComposeSessionStore,
} from '#/store/useComposeSessionStore.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

export interface InlineComposeProps {
    /** Signed-out viewers get nothing, or a prompt that calls `onRequireLogin` when set. */
    isLogin: boolean;
    onRequireLogin?: () => void;
    /**
     * The compose payload (memoize it); null renders nothing. Later changes to
     * the Take tags and attributes are written into the open draft.
     */
    openProps: ComposeModalOpenProps | null;
    /** The prompt shown while the composer cannot edit (signed out, or another composer has the stores). */
    placeholder: ReactNode;
    className?: string;
    /** Called after a post is published from this composer. */
    onSent?: () => void;
}

/**
 * A composer embedded at the top of a timeline with every compose modal
 * feature except drafts. Focus on its text fields unfolds the share and reply
 * pills; a press or focus anywhere else on the page (outside the composer and
 * the modals it opens) folds them away, everything else stays put. The
 * compose stores are singletons, so the composer takes them while it is shown
 * (`useComposeSessionStore`); the compose modal opening on top parks its
 * content and hands it back on close.
 */
export const InlineCompose = memo(function InlineCompose({
    isLogin,
    onRequireLogin,
    openProps,
    placeholder,
    className,
    onSent,
}: InlineComposeProps) {
    if (!isLogin) {
        if (!onRequireLogin) return null;
        return <IdleCompose className={className} placeholder={placeholder} onClick={onRequireLogin} />;
    }
    if (!openProps) return null;
    return (
        <LexicalComposer initialConfig={composerConfig}>
            <InlineComposeUI openProps={openProps} placeholder={placeholder} className={className} onSent={onSent} />
        </LexicalComposer>
    );
});

function IdleCompose({
    placeholder,
    className,
    onClick,
}: {
    placeholder: ReactNode;
    className?: string;
    onClick: () => void;
}) {
    return (
        <div className={cn('border-b border-line px-4 py-3', className)}>
            <button
                type="button"
                className="flex w-full gap-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                onClick={onClick}
            >
                <InlineComposeAvatar linkable={false} />
                <span className="min-w-0 flex-1 truncate py-2 text-[16px] leading-6 text-secondary">{placeholder}</span>
            </button>
        </div>
    );
}

// Clicks on these and on the action row move focus on their own; anywhere else in the composer focuses the editor.
const FOCUSABLE_SELECTOR = `a, button, input, textarea, select, [contenteditable="true"], [role="button"], [tabindex], [${INLINE_COMPOSE_ACTIONS_ATTRIBUTE}]`;
const TEXT_FIELD_SELECTOR = '[contenteditable="true"], input, textarea';

/** A detached copy of the element's children, mounted as nodes rather than re-parsed HTML. */
function cloneChildren(element: HTMLElement | null) {
    if (!element) return null;
    const fragment = document.createDocumentFragment();
    for (const child of element.childNodes) fragment.append(child.cloneNode(true));
    return fragment;
}

function InlineComposeUI({
    openProps,
    placeholder,
    className,
    onSent: onSentProp,
}: Pick<InlineComposeProps, 'placeholder' | 'className' | 'onSent'> & { openProps: ComposeModalOpenProps }) {
    const owner = `inline:${useId()}`;
    const active = useComposeSessionStore((state) => state.owner === owner);
    const modalOwns = useComposeSessionStore((state) => state.owner === COMPOSE_MODAL_OWNER);
    // The composer as it looked when the modal took the stores, shown unchanged until they come back.
    const [frozen, setFrozen] = useState<DocumentFragment | null>(null);
    const [router] = useState(createInlineComposeRouter);
    const [editor] = useLexicalComposerContext();
    const setEditorContent = useSetEditorContent();
    const [expanded, setExpanded] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const openPropsRef = useRef(openProps);
    useLayoutEffect(() => {
        openPropsRef.current = openProps;
    }, [openProps]);

    /** Take the stores (from another inline composer too when `force`), restoring a parked draft first. */
    const claim = useCallback(
        (force: boolean) => {
            const current = useComposeSessionStore.getState().owner;
            if (current === owner || current === COMPOSE_MODAL_OWNER) return;
            if (current !== null && !force) return;
            if (restoreComposeSession(owner)) return;

            takeOverComposeSession(owner);
            const props = openPropsRef.current;
            applyComposeOpenProps(props);
            editor.update(() => $getRoot().clear());
            if (props.chars) setEditorContent(props.chars);
            // The router's default scroll reset would jump the page to the top after every send.
            router.navigate({ to: '/', resetScroll: false });
        },
        [owner, editor, setEditorContent, router],
    );

    // Take the stores while shown, and again whenever they come free (sent, modal closed). Pages kept
    // alive by cacheComponents run this cleanup when hidden, which parks the unsent content.
    useLayoutEffect(() => {
        claim(false);
        const unsubscribe = useComposeSessionStore.subscribe((state, prev) => {
            // The modal takes the stores before React re-renders, so the editing view is still in the DOM.
            if (state.owner === COMPOSE_MODAL_OWNER && prev.owner !== COMPOSE_MODAL_OWNER) {
                setFrozen(prev.owner === owner ? cloneChildren(containerRef.current) : null);
            }
            if (state.owner === null) claim(false);
        });
        return () => {
            unsubscribe();
            parkComposeSession(owner);
        };
    }, [owner, claim]);

    // The Take payload can settle after the draft opened (the position or the event loads later).
    useEffect(() => {
        if (useComposeSessionStore.getState().owner !== owner) return;
        const store = useComposeStateStore.getState();
        if (openProps.takeTags) store.updateTakeTags(openProps.takeTags);
        if (openProps.takeAttributes) store.updateTakeAttributes(openProps.takeAttributes);
    }, [owner, openProps.takeTags, openProps.takeAttributes]);

    const focusEditor = useCallback(() => {
        const unregister = editor.registerRootListener((root) => {
            if (!root) return;
            editor.focus();
            queueMicrotask(unregister);
        });
    }, [editor]);

    // React events bubble through portals along the component tree, so the composer's own popovers,
    // bottom sheets and mention menu count as inside. The document listener checks the same event.
    // A set, not the last event: pointerdown and the focusin it causes both land before either check runs.
    const insideEventsRef = useRef(new WeakSet<Event>());
    const markInside = useCallback(
        (event: SyntheticEvent) => {
            insideEventsRef.current.add(event.nativeEvent);
            if (active) return;
            // Pressing or focusing a link while inactive must not replace it with the editor before click.
            if (event.target instanceof Element && event.target.closest('a')) return;
            claim(true);
            focusEditor();
        },
        [active, claim, focusEditor],
    );

    // Only focus on a text field of the composer itself unfolds it; actions and their pickers don't.
    const onFocusCapture = useCallback(
        (event: FocusEvent<HTMLDivElement>) => {
            markInside(event);
            const target = event.target as Element;
            if (containerRef.current?.contains(target) && target.closest(TEXT_FIELD_SELECTOR)) setExpanded(true);
        },
        [markInside],
    );

    useEffect(() => {
        if (!expanded) return;
        const onOutside = (event: Event) => {
            // A modal opened from the composer (lucky drop, schedule post) is not the rest of the page.
            if (event.target instanceof Element && event.target.closest('[role="dialog"]')) return;
            // React may handle the event before or after this listener; decide once both have run.
            setTimeout(() => {
                if (!insideEventsRef.current.has(event)) setExpanded(false);
            });
        };
        document.addEventListener('pointerdown', onOutside, true);
        document.addEventListener('focusin', onOutside, true);
        return () => {
            document.removeEventListener('pointerdown', onOutside, true);
            document.removeEventListener('focusin', onOutside, true);
        };
    }, [expanded]);

    const onClick = useCallback(
        (event: MouseEvent<HTMLDivElement>) => {
            const target = event.target as Element;
            if (!containerRef.current?.contains(target) || target.closest(FOCUSABLE_SELECTOR)) return;
            editor.focus();
        },
        [editor],
    );

    const onSent = useCallback(() => {
        setExpanded(false);
        useComposeStateStore.getState().clear();
        useComposeScheduleStateStore.getState().resetScheduleState();
        editor.update(() => $getRoot().clear());
        editor.blur();
        // Freeing the stores lets the effect above take them again with a fresh payload.
        releaseComposeSession(owner);
        onSentProp?.();
    }, [editor, owner, onSentProp]);

    const mountFrozen = useCallback(
        (element: HTMLDivElement | null) => {
            if (element && frozen) element.replaceChildren(frozen.cloneNode(true));
        },
        [frozen],
    );

    const context = useMemo(
        () => ({ variant: 'inline' as const, onClose: () => {}, onSent, expanded }),
        [onSent, expanded],
    );

    return (
        <div
            ref={containerRef}
            className={cn('border-b border-line px-4 py-3', className)}
            onPointerDownCapture={markInside}
            onFocusCapture={onFocusCapture}
            onClick={onClick}
        >
            {active ? (
                <ComposeModalContext.Provider value={context}>
                    <RouterProvider router={router} />
                </ComposeModalContext.Provider>
            ) : modalOwns && frozen ? (
                <div className="contents" inert ref={mountFrozen} />
            ) : (
                <div className="flex gap-3">
                    <InlineComposeAvatar
                        fireflyLens={openProps.useFireflyLensAccount}
                        source={
                            openProps.type === 'reply' && typeof openProps.source === 'string'
                                ? openProps.source
                                : undefined
                        }
                    />
                    <span className="min-w-0 flex-1 truncate py-2 text-[16px] leading-6 text-secondary">
                        {placeholder}
                    </span>
                </div>
            )}
        </div>
    );
}
