import { IframeBridgeMethod } from '#/types.js';

const BRIDGE_METHOD_NAMES: ReadonlySet<string> = new Set(Object.values(IframeBridgeMethod));

/** `postMessage` data is caller-controlled; the cast to {@link IframeBridgeMethod} does not check it. */
export function isIframeBridgeMethod(method: unknown): method is IframeBridgeMethod {
    return typeof method === 'string' && BRIDGE_METHOD_NAMES.has(method);
}

/**
 * Which methods each registered frame kind may call. A kind that is missing may call nothing;
 * the embedding parent window is not a frame and is never subject to this policy.
 */
export type IframeBridgePermissions = Readonly<Record<string, readonly IframeBridgeMethod[]>>;

/** The sender kind of a request that came from the window embedding this document. */
export const PARENT_SENDER_KIND = 'parent';

export interface RequestSender {
    /** A kind the host registered the frame under, or {@link PARENT_SENDER_KIND}. */
    kind: string;
}

interface ResolveRequestSenderOptions {
    source: MessageEventSource | null;
    /** The window embedding this document, or null when it is the top-level page. */
    parentWindow: Window | null;
    resolveFrameKind: (source: MessageEventSource | null) => string | null;
}

/**
 * Identifies who sent a request: a frame this page registered, or the page's own parent. Any
 * other window — an opener, a frame nobody registered, a nested frame — gets null and is ignored.
 */
export function resolveRequestSender({
    source,
    parentWindow,
    resolveFrameKind,
}: ResolveRequestSenderOptions): RequestSender | null {
    if (!source) return null;
    const kind = resolveFrameKind(source);
    if (kind) return { kind };
    if (parentWindow && source === parentWindow) return { kind: PARENT_SENDER_KIND };
    return null;
}

export function isMethodAllowed(
    sender: RequestSender,
    method: IframeBridgeMethod,
    permissions?: IframeBridgePermissions,
): boolean {
    if (sender.kind === PARENT_SENDER_KIND || !permissions) return true;
    return permissions[sender.kind]?.includes(method) ?? false;
}
