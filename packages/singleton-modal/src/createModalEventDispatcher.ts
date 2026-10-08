export type ModalEventAction = 'open' | 'close' | 'abort' | 'openAndWaitForClose';

export interface ModalEventDetail<TName extends string = string> {
    name: TName;
    action: ModalEventAction;
    props: unknown;
    error?: Error;
    resolve?: (value: unknown) => void;
    reject?: (error: Error) => void;
}

export interface CreateModalEventDispatcherOptions<TName extends string> {
    eventPrefix: string;
    getDocument?: () => Document | null | undefined;
    /**
     * Mount the deferred host for `name`. Return a promise that resolves once
     * the modal can listen; return null/undefined when the modal is not deferred.
     */
    ensureHost?: (name: TName) => Promise<unknown> | null | undefined;
    /** Called on every dispatch (e.g. warm a related stack). */
    onDispatch?: (name: TName, action: ModalEventAction) => void;
    /**
     * Called on the dispatch a listener actually handled — the first one when the modal is
     * already mounted, otherwise the retry that lands once its deferred host mounts. For an
     * open that is the moment the dialog appears, which the unhandled dispatches before it
     * are not: they can precede it by seconds while the host chunk loads.
     */
    onHandled?: (name: TName, action: ModalEventAction) => void;
    warn?: (message: string) => void;
    retryInterval?: number;
    retryAttempts?: number;
}

export function createModalEventDispatcher<TName extends string>(options: CreateModalEventDispatcherOptions<TName>) {
    const {
        eventPrefix,
        getDocument = () => (typeof document === 'undefined' ? undefined : document),
        ensureHost,
        onDispatch,
        onHandled,
        warn = (message) => console.warn(message),
        retryInterval = 50,
        retryAttempts = 60,
    } = options;

    function dispatchCustomEvent(
        eventName: string,
        detail: ModalEventDetail<TName>,
        init?: Omit<CustomEventInit, 'detail'>,
    ): boolean {
        // `detail`/`cancelable` last so `init` can never disable handled-detection.
        const event = new CustomEvent(eventName, { ...init, detail, cancelable: true });
        getDocument()?.dispatchEvent(event);
        if (!event.defaultPrevented) return false;

        onHandled?.(detail.name, detail.action);
        return true;
    }

    function redispatchUntilHandled(
        eventName: string,
        detail: ModalEventDetail<TName>,
        attempts = retryAttempts,
    ): void {
        if (dispatchCustomEvent(eventName, detail)) return;
        if (attempts <= 0) {
            warn(`[dispatchModalEvent]: ${detail.name} never mounted; dropping the pending open.`);
            detail.reject?.(new Error(`Modal ${detail.name} never mounted.`));
            return;
        }
        setTimeout(() => redispatchUntilHandled(eventName, detail, attempts - 1), retryInterval);
    }

    function dispatchOrActivate(
        name: TName,
        detail: ModalEventDetail<TName>,
        init?: Omit<CustomEventInit, 'detail'>,
    ): void {
        onDispatch?.(name, detail.action);

        const eventName = `${eventPrefix}:${name}`;
        if (dispatchCustomEvent(eventName, detail, init)) return;

        // Close/abort on an unmounted modal is a no-op by definition.
        if (detail.action !== 'open' && detail.action !== 'openAndWaitForClose') return;

        // A modal that is not in a deferred cluster still lives in a lazily loaded host, so an
        // open fired before that host mounts (a click right after hydration) must be retried too.
        const pending = ensureHost?.(name) ?? Promise.resolve();
        void pending.then(() => redispatchUntilHandled(eventName, detail));
    }

    function dispatch(
        name: TName,
        action: 'open' | 'close',
        payload: unknown,
        init?: Omit<CustomEventInit, 'detail'>,
    ): void {
        dispatchOrActivate(name, { name, action, props: payload }, init);
    }

    function openAndWaitForClose(name: TName, payload?: unknown): Promise<unknown> {
        return new Promise((resolve, reject) => {
            dispatchOrActivate(name, {
                name,
                action: 'openAndWaitForClose',
                props: payload,
                resolve,
                reject,
            });
        });
    }

    return { dispatch, openAndWaitForClose };
}
