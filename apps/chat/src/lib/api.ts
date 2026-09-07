import type { MessageStreamEvent } from 'eve/client';

import { EVE_HOST } from '#/constants.js';
import { getAuthHeaders } from '#/lib/auth.js';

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
    readonly modelId?: string | null;
}

export interface ChatSessionHistory {
    readonly session: ChatSessionRow;
    readonly events: readonly MessageStreamEvent[];
}

type ApiResult<T> = { ok: true } & T;

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = await getAuthHeaders();
    const response = await fetch(`${EVE_HOST}${path}`, {
        ...init,
        headers: { ...headers, ...init?.headers, ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
    });

    const body = (await response.json()) as ApiResult<T> | { ok: false; error: string };
    if (!body.ok) throw new Error(body.error);
    return body as ApiResult<T>;
}

export function listSessions(options?: { archived?: boolean }): Promise<{ sessions: ChatSessionRow[] }> {
    const query = options?.archived ? '?archived=true' : '';
    return apiFetch(`/api/sessions${query}`);
}

export function getSessionHistory(sessionId: string): Promise<ChatSessionHistory> {
    return apiFetch(`/api/sessions/${sessionId}/history`);
}

export function updateSession(
    sessionId: string,
    patch: { title?: string; isPinned?: boolean; isArchived?: boolean },
): Promise<{ session: ChatSessionRow }> {
    return apiFetch(`/api/sessions/${sessionId}`, { method: 'PATCH', body: JSON.stringify(patch) });
}

export function deleteSession(sessionId: string): Promise<Record<string, never>> {
    return apiFetch(`/api/sessions/${sessionId}`, { method: 'DELETE' });
}

export interface FollowupSuggestionsResult {
    readonly turnId: string | null;
    readonly sequence: number | null;
    readonly suggestions: readonly string[];
    /** `"pending"`: the tail of the thread is not a finished reply yet — nothing was generated. */
    readonly source: 'generated' | 'cache' | 'pending';
}

/** Up to three things the user could say next, for the chips under the last reply. */
export function fetchFollowupSuggestions(sessionId: string): Promise<FollowupSuggestionsResult> {
    return apiFetch(`/api/sessions/${sessionId}/suggestions`, { method: 'POST' });
}

/** One row of the credential provider registry — what a settings form renders from. */
export interface CredentialProviderInfo {
    readonly provider: string;
    readonly label: string;
    readonly requiredFields: readonly string[];
    readonly optionalFields: readonly string[];
}

/** A stored credential, fields masked — the plaintext never leaves the server. */
export interface StoredCredential {
    readonly provider: string;
    readonly label: string;
    readonly fields: Readonly<Record<string, string>>;
    readonly updatedAt: string;
}

export interface CredentialsResult {
    readonly providers: readonly CredentialProviderInfo[];
    readonly credentials: readonly StoredCredential[];
}

/** The caller's stored third-party API keys (masked) plus the registry the form renders from. */
export function getCredentials(): Promise<CredentialsResult> {
    return apiFetch('/api/credentials');
}

/**
 * Stores or replaces one provider's whole field set. `PUT` is atomic — the
 * fields sent are the fields kept. `resumeCallback` is a bind card's
 * `authorization.url` value, passed back verbatim so the agent resumes the
 * turn that parked for these keys.
 */
export function putCredential(
    provider: string,
    fields: Record<string, string>,
    resumeCallback?: string,
): Promise<{ credential: StoredCredential; resumed?: boolean }> {
    return apiFetch(`/api/credentials/${encodeURIComponent(provider)}`, {
        method: 'PUT',
        body: JSON.stringify(resumeCallback ? { fields, resumeCallback } : { fields }),
    });
}

/** Immediate revocation — the agent loses the key on its next tool call. Idempotent. */
export function deleteCredential(provider: string): Promise<Record<string, never>> {
    return apiFetch(`/api/credentials/${encodeURIComponent(provider)}`, { method: 'DELETE' });
}

type SessionControl = 'clear' | 'compact' | 'reset';

/**
 * `/eve/v1/session/:id/{clear,compact,reset}` — framework routes addressed
 * by the durable session id, not under `/api/*`, so they do not use the
 * `{ ok: true, ... }` envelope the read-model routes do. Both `accepted` and
 * `no_active_session` come back as success; the result lands on the open
 * event stream (`context.cleared` / `compaction.completed`, then
 * `session.waiting`).
 */
async function postSessionControl(action: SessionControl, sessionId: string): Promise<void> {
    const headers = await getAuthHeaders();
    const response = await fetch(`${EVE_HOST}/eve/v1/session/${encodeURIComponent(sessionId)}/${action}`, {
        method: 'POST',
        headers,
    });
    if (!response.ok) {
        const label = action.charAt(0).toUpperCase() + action.slice(1);
        throw new Error(`${label} failed (${response.status})`);
    }
}

export function compactSession(sessionId: string): Promise<void> {
    return postSessionControl('compact', sessionId);
}

export function clearSession(sessionId: string): Promise<void> {
    return postSessionControl('clear', sessionId);
}

/** Retires the session for good; a fresh conversation needs a new session. */
export function resetSession(sessionId: string): Promise<void> {
    return postSessionControl('reset', sessionId);
}
