/**
 * The iframes a host page takes bridge requests from.
 *
 * Every embedded app (wallet, DM, chat, campaign pages) is served same-origin through a rewrite,
 * and so is any other frame that points at this site, or a window that opened this one. So
 * `event.origin` cannot tell the wallet iframe from a stray same-origin frame; only the element
 * the host mounted can. A host registers each frame under a kind, and `onRequest` dispatches for
 * a registered `contentWindow` only, with the method policy the host declared for that kind.
 */
const registeredFrames = new Map<HTMLIFrameElement, string>();

/** Registers `frame` as a `kind` peer until the returned function is called. */
export function registerBridgeFrame(kind: string, frame: HTMLIFrameElement): () => void {
    registeredFrames.set(frame, kind);
    return () => {
        if (registeredFrames.get(frame) === kind) registeredFrames.delete(frame);
    };
}

/** The kind `source` was registered under, or null for any window the host did not register. */
export function resolveRegisteredFrameKind(source: MessageEventSource | null): string | null {
    if (!source) return null;

    for (const [frame, kind] of registeredFrames) {
        if (frame.contentWindow === source) return kind;
    }

    return null;
}
