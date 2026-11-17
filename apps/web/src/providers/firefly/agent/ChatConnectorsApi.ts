import { EveApiError, eveApiFetch } from '#/providers/firefly/agent/EveApi.js';

/** A third-party account the user links with their own OAuth sign-in (Notion, Todoist). */
export interface ChatConnector {
    readonly id: string;
    readonly displayName: string;
    readonly connected: boolean;
    /** Who connected, as the provider reported it; never holds a token. */
    readonly account?: { readonly name?: string };
    readonly connectedAt?: string;
}

/** Connectors this deployment offers, linked or not. Empty when the agent has none configured (503). */
export async function listChatConnectors(): Promise<readonly ChatConnector[]> {
    try {
        const { connectors } = await eveApiFetch<{ connectors: ChatConnector[] }>('/api/connectors');
        return connectors;
    } catch (error) {
        if (error instanceof EveApiError && error.status === 503) return [];
        throw error;
    }
}

/** Starts a sign-in from settings; answers the provider's consent page, to open in a new tab. */
export async function connectChatConnector(id: string): Promise<string> {
    const { url } = await eveApiFetch<{ url: string }>(`/api/connectors/${encodeURIComponent(id)}/connect`, {
        method: 'POST',
    });
    return url;
}

/** Unlinks the account and revokes its tokens at the provider. Idempotent. */
export function disconnectChatConnector(id: string): Promise<{ disconnected: boolean }> {
    return eveApiFetch(`/api/connectors/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
