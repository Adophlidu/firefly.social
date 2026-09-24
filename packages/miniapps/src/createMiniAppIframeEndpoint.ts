import type { HostEndpoint } from '@farcaster/miniapp-host';

export interface MiniAppIframeEndpointOptions {
    /** The iframe the mini app runs in. */
    iframe: HTMLIFrameElement;
    /** Origin the mini app is loaded from; the only origin the host talks to. */
    origin: string;
    /** Where `message` events are listened for; defaults to `globalThis`. */
    target?: EventTarget;
    /** Receives every emitted client / eth-provider event while on. */
    debug?: boolean;
}

/**
 * Returns the origin of a mini app URL, or null when the URL does not parse or
 * is not http(s). A null origin means the host must not be exposed at all.
 */
export function resolveMiniAppOrigin(url: string | null | undefined): string | null {
    if (!url || !URL.canParse(url)) return null;
    const { protocol, origin } = new URL(url);
    return protocol === 'https:' || protocol === 'http:' ? origin : null;
}

/**
 * The host side of the mini app channel, bound to one iframe.
 *
 * The SDK's own iframe endpoint listens on `globalThis` and Comlink only checks
 * `event.origin` against the allow-list, so any window able to post to the tab
 * (another embed, an opener, the mini app after navigating elsewhere) could call
 * host methods. This endpoint additionally requires `event.source` to be the
 * iframe's window and `event.origin` to be the mini app origin, and it only
 * ever replies to that origin.
 */
export function createMiniAppIframeEndpoint({
    iframe,
    origin,
    target,
    debug = false,
}: MiniAppIframeEndpointOptions): HostEndpoint {
    const eventTarget = target ?? globalThis;
    const filtered = new WeakMap<EventListenerOrEventListenerObject, EventListener>();

    function isFromMiniApp(event: Event): event is MessageEvent {
        if (!('source' in event) || !('origin' in event)) return false;
        const { contentWindow } = iframe;
        if (!contentWindow) return false;
        return event.source === contentWindow && event.origin === origin;
    }

    function postToMiniApp(message: unknown, transfer?: Transferable[]) {
        iframe.contentWindow?.postMessage(message, origin, transfer);
    }

    return {
        postMessage: postToMiniApp,
        addEventListener: (type, listener, options) => {
            let wrapped = filtered.get(listener);
            if (!wrapped) {
                wrapped = (event) => {
                    if (!isFromMiniApp(event)) return;
                    if (typeof listener === 'function') listener(event);
                    else listener.handleEvent(event);
                };
                filtered.set(listener, wrapped);
            }
            eventTarget.addEventListener(type, wrapped, options);
        },
        removeEventListener: (type, listener, options) => {
            const wrapped = filtered.get(listener);
            if (wrapped) eventTarget.removeEventListener(type, wrapped, options);
        },
        emit: (event) => {
            if (debug) console.debug('frameEvent', event);
            postToMiniApp({ type: 'frameEvent', event });
        },
        emitEthProvider: (event, params) => {
            if (debug) console.debug('fc:emitEthProvider', event, params);
            postToMiniApp({ type: 'frameEthProviderEvent', event, params });
        },
    };
}
