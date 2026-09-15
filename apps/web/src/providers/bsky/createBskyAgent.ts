import { BskyClient } from '#/providers/bsky/BskyClient.js';
import { SessionManager } from '#/providers/bsky/SessionManager.js';

export function createBskyPublicAgent(serviceUrl: string | URL) {
    return new BskyClient({
        fetchHandler: (url, init) => globalThis.fetch(new URL(url, serviceUrl), init),
    });
}

export function createBskySessionAgent() {
    return new BskyClient(new SessionManager());
}
