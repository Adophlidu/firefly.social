import { FireflyAuthClient } from '@dimensiondev/auth';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';

import { settings } from '#/settings/index.js';

// Same browser→eve path as EveApi / apps/chat (CORS allows this origin). The old
// `/api/chat/*` server proxy re-forged Origin and often arrived at eve without a
// usable Authorization header, which made archived/shared lists 401 while
// usage/memories (direct) still worked.

// A separate client instance from apps/chat's own (and from apps/web's SessionHolder),
// same pattern already used there: `mode: 'web'` reads the shared `firefly-state`
// localStorage session used across every firefly.social/* sub-site on this origin.
// Rotates against the same API and policy as SessionHolder.
const fireflyAuthClient = new FireflyAuthClient({
    mode: 'web',
    fireflyRootUrl: settings.FIREFLY_ROOT_URL,
    policy: envs.external.NEXT_PUBLIC_FIREFLY_JWT_V3 === STATUS.Enabled ? 'auto' : 'legacy',
});

async function getChatAuthHeaders(): Promise<Record<string, string>> {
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
    /** Optional until every agent deploy serves it. */
    readonly isBookmarked?: boolean;
    readonly bookmarkedAt?: string | null;
    readonly createdAt: string;
    readonly updatedAt: string;
    readonly continuationToken?: string;
    readonly modelId?: string | null;
    /** The thread this one continues. Optional until every agent deploy serves it. */
    readonly continuedFrom?: string | null;
}

type ApiResult<T> = { ok: true } & T;

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = await getChatAuthHeaders();
    const response = await fetch(`${settings.EVE_HOST}/api${path}`, {
        ...init,
        headers: { ...headers, ...init?.headers, ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
    });

    const body = (await response.json()) as ApiResult<T> | { ok: false; error: string };
    if (!body.ok) throw new Error(body.error);
    return body as ApiResult<T>;
}

export interface ChatArtifactRow {
    readonly artifactId: string;
    readonly title: string;
    readonly kind: string;
    readonly mediaType: string;
    /** Of the latest version. */
    readonly filename: string;
    readonly sizeBytes: number;
    readonly latestVersion: number;
    /** The latest version's preview as a data URL. Null for kinds without one, or until the agent draws it. */
    readonly thumbnail?: string | null;
    readonly updatedAt: string;
}

export interface ChatArtifactsPage {
    readonly artifacts: ChatArtifactRow[];
    /** Present when another page exists; pass it back as `cursor`. */
    readonly nextCursor?: string;
}

export function listChatArtifacts(options: { q?: string; cursor?: string }): Promise<ChatArtifactsPage> {
    const params = new URLSearchParams();
    if (options.q) params.set('q', options.q);
    if (options.cursor) params.set('cursor', options.cursor);
    return apiFetch(`/artifacts?${params.toString()}`);
}

/** Matches the agent's default page size for `GET /api/sessions`. */
export const CHAT_SESSIONS_PAGE_SIZE = 40;

export interface ChatSessionsPage {
    readonly sessions: ChatSessionRow[];
    /** Present when another page exists; pass it back as `cursor`. */
    readonly nextCursor?: string;
}

export function listChatSessions(options?: {
    archived?: boolean;
    bookmarked?: boolean;
    limit?: number;
    cursor?: string;
}): Promise<ChatSessionsPage> {
    const params = new URLSearchParams();
    if (options?.archived) params.set('archived', 'true');
    if (options?.bookmarked) params.set('bookmarked', 'true');
    params.set('limit', String(options?.limit ?? CHAT_SESSIONS_PAGE_SIZE));
    if (options?.cursor) params.set('cursor', options.cursor);
    const query = params.toString();
    return apiFetch(`/sessions${query ? `?${query}` : ''}`);
}

/** One thread's row. */
export function getChatSession(sessionId: string): Promise<{ session: ChatSessionRow }> {
    return apiFetch(`/sessions/${sessionId}`);
}

export function updateChatSession(
    sessionId: string,
    patch: { title?: string; isPinned?: boolean; isArchived?: boolean; isBookmarked?: boolean },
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
