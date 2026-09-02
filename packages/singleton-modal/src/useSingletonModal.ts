import { type ForwardedRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';

import type { SingletonModalRefCreator } from '#/SingletonModal.js';

export type { SingletonModalRefCreator };

export interface SingletonModalOptions<OpenProps, CloseProps> {
    /**
     * Full document event name to listen on (e.g. `firefly:modal:login-modal`).
     * If omitted, only the ref API works.
     */
    eventName?: string;

    onOpen?: (props: OpenProps, dispatch: ReturnType<SingletonModalRefCreator<OpenProps, CloseProps>>) => void;
    onClose?: (props: CloseProps, dispatch: ReturnType<SingletonModalRefCreator<OpenProps, CloseProps>>) => void;
    onAbort?: (error: Error, dispatch: ReturnType<SingletonModalRefCreator<OpenProps, CloseProps>>) => void;
}

export function useSingletonModal<OpenProps, CloseProps>(
    ref: ForwardedRef<SingletonModalRefCreator<OpenProps, CloseProps>>,
    options: SingletonModalOptions<OpenProps, CloseProps> = {},
) {
    type T = SingletonModalRefCreator<OpenProps, CloseProps>;

    const [open, setOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const dispatchRef = useRef<ReturnType<T>>(null);
    const optionsRef = useRef<typeof options>(null);
    const openRef = useRef(open);
    const pendingResolveRef = useRef<((value: unknown) => void) | null>(null);
    const pendingRejectRef = useRef<((error: Error) => void) | null>(null);
    optionsRef.current = options;
    openRef.current = open;

    const creator: T = useCallback((dispatchOpen, dispatchClose, dispatchAbort) => {
        dispatchRef.current = {
            peek() {
                return openRef.current;
            },
            open(props) {
                optionsRef.current?.onOpen?.(props, this);
                dispatchOpen(props);
                setOpen(true);
                setMounted(true);
            },
            close(props) {
                optionsRef.current?.onClose?.(props, this);
                dispatchClose(props);
                setOpen(false);
                pendingResolveRef.current?.(props as unknown);
                pendingResolveRef.current = null;
                pendingRejectRef.current = null;
            },
            abort(error) {
                optionsRef.current?.onAbort?.(error, this);
                dispatchAbort(error);
                setOpen(false);
                pendingRejectRef.current?.(error);
                pendingResolveRef.current = null;
                pendingRejectRef.current = null;
            },
        };
        return dispatchRef.current;
    }, []);

    useImperativeHandle(ref, () => creator, [creator]);

    const { eventName } = options;
    useEffect(() => {
        if (!eventName || !dispatchRef.current) return;

        const handleModalEvent = (event: Event) => {
            const { detail } = event as CustomEvent<{
                action: 'open' | 'close' | 'abort' | 'openAndWaitForClose';
                props?: OpenProps | CloseProps;
                error?: Error;
                resolve?: (value: unknown) => void;
                reject?: (error: Error) => void;
            }>;

            if (!dispatchRef.current) return;

            // Mark the event as handled so the dispatcher knows the modal is
            // mounted; unhandled opens of deferred modals are re-dispatched
            // after their host mounts.
            event.preventDefault();

            const { action, props, error } = detail;
            if (action === 'open') {
                dispatchRef.current.open(props as OpenProps);
            } else if (action === 'openAndWaitForClose') {
                pendingResolveRef.current = detail.resolve ?? null;
                pendingRejectRef.current = detail.reject ?? null;
                dispatchRef.current.open(props as OpenProps);
            } else if (action === 'close') {
                dispatchRef.current.close((props ?? undefined) as CloseProps);
            } else if (action === 'abort' && error) {
                dispatchRef.current.abort?.(error);
            }
        };

        document.addEventListener(eventName, handleModalEvent);
        return () => document.removeEventListener(eventName, handleModalEvent);
    }, [eventName]);

    return [open, dispatchRef.current, mounted, optionsRef] as const;
}
