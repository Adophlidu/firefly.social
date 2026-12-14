import { bom } from '@dimensiondev/utils/bom';
import { timeout } from '@dimensiondev/utils/timeout';

import { resolveRegisteredFrameKind } from '#/frameRegistry.js';
import { getTargetWindow } from '#/getTargetWindow.js';
import {
    type IframeBridgePermissions,
    isIframeBridgeMethod,
    isMethodAllowed,
    type RequestSender,
    resolveRequestSender,
} from '#/requestPolicy.js';
import {
    DEFAULT_REQUEST_TIMEOUT_MS,
    type IframeBridgeMessage,
    IframeBridgeMethod,
    type IframeBridgeRequestArguments,
    type IframeBridgeRequestOptions,
    type IframeBridgeResponseResult,
} from '#/types.js';

const REQUEST_ONLY_METHODS = [
    IframeBridgeMethod.LOGIN,
    IframeBridgeMethod.COMPOSE,
    IframeBridgeMethod.ENQUEUE_MESSAGE,
    IframeBridgeMethod.NAVIGATE,
    IframeBridgeMethod.CHANGE_LANGUAGE,
    IframeBridgeMethod.DM_OPEN_PREVIEW_MEDIA,
    IframeBridgeMethod.FIREFLY_WALLET_VISIBILITY,
    IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE,
    IframeBridgeMethod.FIREFLY_WALLET_OPEN,
    IframeBridgeMethod.FIREFLY_WALLET_CLOSE,
    IframeBridgeMethod.FIREFLY_WALLET_AUTHORIZED,
    IframeBridgeMethod.FIREFLY_WALLET_ADD_SESSION_SIGNER,
    IframeBridgeMethod.FIREFLY_WALLET_NOTIFY,
    IframeBridgeMethod.MASKO_PLAY_ANIMATION,
    IframeBridgeMethod.MASKO_SHOW_TEXT,
    IframeBridgeMethod.ENABLE_SYNC_SESSION,
    IframeBridgeMethod.FIREFLY_WALLET_SKIP_WALLET_AUTH,
];

interface Payload {
    result?: unknown;
    error?: string;
}

interface PendingRequest {
    targetWindow: Window;
    settle: (payload: Payload) => void;
}

export interface IframeBridgeRequestHandlerOptions {
    /**
     * Method policy per registered frame kind. Without it every registered frame may call every
     * method; with it a kind that is not listed may call nothing.
     */
    permissions?: IframeBridgePermissions;
}

/** The window embedding this document, or null when it is the top-level page. */
function resolveParentWindow(): Window | null {
    const currentWindow = bom.window;
    if (!currentWindow) return null;
    return currentWindow.parent !== currentWindow ? currentWindow.parent : null;
}

/** A window this page exchanges bridge messages with: its parent, or a frame it registered. */
function isBridgePeer(source: MessageEventSource | null): boolean {
    return !!resolveRequestSender({
        source,
        parentWindow: resolveParentWindow(),
        resolveFrameKind: resolveRegisteredFrameKind,
    });
}

async function sendMessage<T extends IframeBridgeMethod>(
    method: T,
    id: string,
    params: IframeBridgeRequestArguments[T],
    options?: IframeBridgeRequestOptions,
) {
    const targetWindow = await getTargetWindow(
        options?.targetIframeId ? { iframeId: options.targetIframeId } : undefined,
    );
    if (!targetWindow) {
        console.warn(`[iframe-bridge] Target window is not available for method: ${method}`);
        return;
    }

    const message: IframeBridgeMessage = {
        type: 'iframe-bridge-request',
        method,
        id,
        params,
    };
    // Both ends only accept same-origin messages (see the listeners below), so never broadcast to '*'.
    targetWindow.postMessage(message, { targetOrigin: bom.window?.location.origin ?? '/' });
}

export class IframeBridgeProvider {
    private callbacks = new Map<string, PendingRequest>();
    private messageListener?: (event: MessageEvent) => void;

    private installMessageListener() {
        if (!bom.window || this.messageListener) return;

        this.messageListener = (event: MessageEvent) => {
            // Only accept messages from same origin
            if (event.origin !== bom.window?.location.origin) return;

            const message = event.data as IframeBridgeMessage;
            if (message?.type !== 'iframe-bridge-response') return;
            if (!isBridgePeer(event.source)) return;

            const { id, payload } = message;
            const pending = this.callbacks.get(id);
            // Bind the answer to the window the request was posted to, so another registered
            // frame cannot forge a signature or tx hash for a request aimed at the wallet.
            if (!pending || event.source !== pending.targetWindow || !payload) return;
            pending.settle(payload);
        };

        bom.window.addEventListener('message', this.messageListener);
    }

    private removeMessageListener() {
        if (!bom.window || !this.messageListener) return;

        bom.window.removeEventListener('message', this.messageListener);
        this.messageListener = undefined;
    }

    /**
     * Return true if iframe communication is supported.
     */
    get supported() {
        if (!bom.window) return false;
        return true;
    }

    /**
     * Send a request to the iframe or parent window.
     * @param method
     * @param params
     * @returns
     */
    async request<T extends IframeBridgeMethod>(
        method: T,
        params: IframeBridgeRequestArguments[T],
        options?: IframeBridgeRequestOptions,
    ) {
        const requestId = crypto.randomUUID();

        if (REQUEST_ONLY_METHODS.includes(method) && !options?.awaitResponse) {
            await sendMessage(method, requestId, params, options);
            return Promise.resolve() as unknown as Promise<IframeBridgeResponseResult[T]>;
        }

        this.installMessageListener();

        const targetWindow = await getTargetWindow(
            options?.targetIframeId ? { iframeId: options.targetIframeId } : undefined,
        );
        if (!targetWindow) {
            throw new Error(`[iframe-bridge] Target window is not available for method: ${method}`);
        }

        return timeout(
            new Promise<IframeBridgeResponseResult[T]>((resolve, reject) => {
                // Register before posting so a fast reply cannot arrive unbound.
                this.callbacks.set(requestId, {
                    targetWindow,
                    settle: (payload: Payload) => {
                        const { error, result } = payload;
                        if (error) reject(new Error(error));
                        else resolve(result as IframeBridgeResponseResult[T]);
                    },
                });

                const message: IframeBridgeMessage = {
                    type: 'iframe-bridge-request',
                    method,
                    id: requestId,
                    params,
                };
                targetWindow.postMessage(message, { targetOrigin: bom.window?.location.origin ?? '/' });
            }),
            options?.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS,
            `[iframe-bridge] request ${method} timeout.`,
        ).finally(() => {
            this.callbacks.delete(requestId);
        });
    }

    /**
     * Reject every request still waiting for an answer. For the host to call right before it
     * reloads a frame: the frame's pending work is lost with it, and without this the callers would
     * only hear back from the request timeout.
     */
    abortPendingRequests(reason: string) {
        const pending = Array.from(this.callbacks.values());
        this.callbacks.clear();

        for (const request of pending) request.settle({ error: reason });
    }

    /**
     * Handle incoming requests from iframe or parent window.
     * This method should be called to set up the request handler.
     *
     * A request is dispatched only when it comes from this page's parent window or from a frame
     * the page registered with `registerBridgeFrame`; the handler receives the sender's kind so it
     * can scope what it does with the request. Anything else same-origin is dropped.
     * @param handler Function to handle incoming requests
     * @param options Per-kind method policy for registered frames
     */
    onRequest(
        handler: <T extends IframeBridgeMethod>(
            method: T,
            params: IframeBridgeRequestArguments[T],
            sender: RequestSender,
        ) => Promise<IframeBridgeResponseResult[T]> | IframeBridgeResponseResult[T],
        options?: IframeBridgeRequestHandlerOptions,
    ) {
        if (!bom.window) return () => {};

        const messageListener = (event: MessageEvent) => {
            // Only accept messages from same origin
            if (event.origin !== bom.window?.location.origin) return;

            const message = event.data as IframeBridgeMessage;
            if (message?.type !== 'iframe-bridge-request') return;

            const { method, params, id } = message;

            const sender = resolveRequestSender({
                source: event.source,
                parentWindow: resolveParentWindow(),
                resolveFrameKind: resolveRegisteredFrameKind,
            });
            if (!sender) {
                console.debug(`[iframe-bridge] Ignored ${method} from a window that is not a registered frame.`);
                return;
            }

            // Handle the request
            Promise.resolve()
                .then(() => {
                    // The parent skips the per-kind allowlist. A name that is not a bridge method
                    // would otherwise index the handler map and reach Object.prototype (`toString`,
                    // `constructor`).
                    if (!isIframeBridgeMethod(method)) {
                        throw new Error('[iframe-bridge] Unknown bridge method.');
                    }
                    if (!isMethodAllowed(sender, method, options?.permissions)) {
                        throw new Error(`[iframe-bridge] ${method} is not permitted for ${sender.kind} frames.`);
                    }
                    return handler(method, params as IframeBridgeRequestArguments[typeof method], sender);
                })
                .then((result) => {
                    const response: IframeBridgeMessage = {
                        type: 'iframe-bridge-response',
                        method,
                        id,
                        payload: { result },
                    };
                    event.source?.postMessage(response, { targetOrigin: event.origin });
                })
                .catch((error) => {
                    const response: IframeBridgeMessage = {
                        type: 'iframe-bridge-response',
                        method,
                        id,
                        payload: { error: error instanceof Error ? error.message : String(error) },
                    };
                    event.source?.postMessage(response, { targetOrigin: event.origin });
                });
        };

        bom.window.addEventListener('message', messageListener);

        return () => {
            bom.window?.removeEventListener('message', messageListener);
        };
    }

    /**
     * Clean up resources
     */
    destroy() {
        this.removeMessageListener();
        this.callbacks.clear();
    }
}

export const iframeBridgeProvider = new IframeBridgeProvider();
