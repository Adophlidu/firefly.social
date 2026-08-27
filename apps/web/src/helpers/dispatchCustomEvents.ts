import type { SocialSource } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';

import type {
    EVENT_FIREFLY_SESSION_EXPIRED,
    EVENT_FIREFLY_SESSION_FORBIDDEN,
    EVENT_FIREFLY_SESSION_REFRESHED,
    EVENT_FIREFLY_SESSION_SWITCHED,
    EVENT_FIREFLY_SESSION_UNAUTHORIZED,
} from '#/constants/event.js';
import type { Account } from '#/providers/types/Account.js';

interface CustomEvents {
    [EVENT_FIREFLY_SESSION_FORBIDDEN]: void;
    [EVENT_FIREFLY_SESSION_EXPIRED]: { account?: Account; source?: SocialSource };
    /** Serialized FireflySession string — use SessionFactory.createSession() to restore. */
    [EVENT_FIREFLY_SESSION_REFRESHED]: string;
    /** Another tab selected a different Firefly account; reload local stores without deleting shared state. */
    [EVENT_FIREFLY_SESSION_SWITCHED]: void;
    /** Fired once when the session is unrecoverably unauthorized (401 survived a refresh). */
    [EVENT_FIREFLY_SESSION_UNAUTHORIZED]: void;
    'hls-player-play': HTMLVideoElement;
}

export function dispatchCustomEvent<K extends keyof CustomEvents>(
    eventName: K,
    detail?: CustomEvents[K],
    init?: Omit<CustomEventInit, 'detail'>,
): void {
    bom.document?.dispatchEvent(new CustomEvent(eventName, { detail, ...init }));
}

export function listenCustomEvent<K extends keyof CustomEvents>(
    eventName: K,
    handler: (event: CustomEvent<CustomEvents[K]>) => void,
    options?: boolean | AddEventListenerOptions,
): () => void {
    const handler_ = (event: Event) => handler(event as CustomEvent<CustomEvents[K]>);
    bom.document?.addEventListener(eventName, handler_, options);
    return () => bom.document?.removeEventListener(eventName, handler_, options);
}
