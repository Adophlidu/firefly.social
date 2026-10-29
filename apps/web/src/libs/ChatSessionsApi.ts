import { FireflyAuthClient } from '@dimensiondev/auth';

// Routed through apps/web's own /api/chat/sessions/* proxy (apps/web/src/app/api/chat/sessions/)
// rather than fetching the eve backend directly: a direct browser->EVE_HOST call from this
// app's origin hits the same CORS wall apps/chat already has, and unlike apps/chat this app
// isn't reverse-proxied same-origin with the backend anywhere. The proxy route re-forwards
// this same Authorization header server-side, where CORS doesn't apply.

// A separate client instance from apps/chat's own (and from apps/web's SessionHolder),
// same pattern already used there: `mode: 'web'` reads the shared `firefly-state`
// localStorage session used across every firefly.social/* sub-site on this origin.
const fireflyAuthClient = new FireflyAuthClient({ mode: 'web' });

export async function getChatAuthHeaders(): Promise<Record<string, string>> {
    const token = await fireflyAuthClient.getAccessToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
}

export interface ChatSessionRow {
    readonly sessionId: string;
    readonly channel: string | null;
    readonly title: string | null;
    readonly isPinned: boolean;
    readonly pinnedAt: string | null;
    readonly isArchived: boolean;
    readonly archivedAt: string | null;
    readonly createdAt: string;
    readonly updatedAt: string;
    readonly continuationToken?: string;
    readonly modelId?: string | null;
}

type ApiResult<T> = { ok: true } & T;

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = await getChatAuthHeaders();
    const response = await fetch(`/api/chat${path}`, {
        ...init,
        headers: { ...headers, ...init?.headers, ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
    });

    const body = (await response.json()) as ApiResult<T> | { ok: false; error: string };
    if (!body.ok) throw new Error(body.error);
    return body as ApiResult<T>;
}

export function listChatSessions(options?: { archived?: boolean }): Promise<{ sessions: ChatSessionRow[] }> {
    const query = options?.archived ? '?archived=true' : '';
    return apiFetch(`/sessions${query}`);
}

export function updateChatSession(
    sessionId: string,
    patch: { title?: string; isPinned?: boolean; isArchived?: boolean },
): Promise<{ session: ChatSessionRow }> {
    return apiFetch(`/sessions/${sessionId}`, { method: 'PATCH', body: JSON.stringify(patch) });
}

export function deleteChatSession(sessionId: string): Promise<Record<string, never>> {
    return apiFetch(`/sessions/${sessionId}`, { method: 'DELETE' });
}

/** Archives every unarchived thread, pinned ones included. */
export function archiveAllChatSessions(): Promise<{ count: number }> {
    return apiFetch('/sessions?all=true', { method: 'PATCH', body: JSON.stringify({ isArchived: true }) });
}

/** Deletes every thread, archived ones included; their share links go with them. */
export function deleteAllChatSessions(): Promise<{ count: number }> {
    return apiFetch('/sessions?all=true', { method: 'DELETE' });
}

/** A live public share link the user published from one of their threads. */
export interface ChatShareRow {
    readonly shareId: string;
    readonly sessionId: string;
    readonly title: string | null;
    readonly createdAt: string;
}

export function listChatShares(): Promise<{ shares: ChatShareRow[] }> {
    return apiFetch('/shares');
}

export function revokeChatShare(shareId: string): Promise<Record<string, never>> {
    return apiFetch(`/shares/${shareId}`, { method: 'DELETE' });
}
