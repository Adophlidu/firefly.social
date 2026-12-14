import type { MessageFeedback } from '@dimensiondev/ui/MessageActions';
import { ClientError, type SessionStreamEvent } from 'eve/client';

import { EVE_HOST } from '#/constants.js';
import { getAuthHeaders } from '#/lib/auth.js';
import { installAuthUnavailableRetry } from '#/lib/authUnavailable.js';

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
    readonly modelId?: string | null;
    /** The thread this one continues. Optional until every agent deploy serves it, like the next one. */
    readonly continuedFrom?: string | null;
    /** The thread that continues this one. */
    readonly continuedBy?: string | null;
}

export interface ChatSessionHistory {
    readonly session: ChatSessionRow;
    /** The durable stream as eve 1.0 (stream v27) reads it, each event with its `meta.position`. */
    readonly events: readonly SessionStreamEvent[];
    /** Rating per assistant turn id. Optional until every agent deploy serves it. */
    readonly feedback?: Readonly<Record<string, MessageFeedback>>;
    /** Dislike comments keyed by turn id. Only turns that have one. */
    readonly feedbackComments?: Readonly<Record<string, string>>;
    /**
     * The durable tail of the stream. eve 1.0 resumes from the lines `events`
     * cover (their `meta.position`), not from this; it only tells which of two
     * histories reaches further. Optional until every agent deploy serves it.
     */
    readonly streamIndex?: number;
    /**
     * The line `events` starts at. `0` is the whole thread. When it echoes the
     * `?from=` cursor, `events` continues a cache; optional until every agent
     * deploy sends it.
     */
    readonly from?: number;
}

/** A request the agent answered with an error; `status` is its HTTP status. */
export class ApiError extends Error {
    constructor(
        message: string,
        readonly status: number,
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

type ApiResult<T> = { ok: true } & T;

/** A string body is JSON; any other body (a raw file upload) brings its own `Content-Type`. */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = await getAuthHeaders();
    const response = await fetch(`${EVE_HOST}${path}`, {
        ...init,
        headers: {
            ...headers,
            ...init?.headers,
            ...(typeof init?.body === 'string' ? { 'Content-Type': 'application/json' } : {}),
        },
    });

    let body: unknown;
    try {
        body = await response.json();
    } catch {
        throw new Error(`Request failed (${response.status})`);
    }

    if (typeof body !== 'object' || body === null || !('ok' in body)) {
        throw new Error(`Request failed (${response.status})`);
    }
    const result = body as ApiResult<T> | { ok: false; error: string };
    if (!result.ok) throw new ApiError(result.error, response.status);
    return result;
}

/** Matches the agent's default page size for `GET /api/sessions`. */
const CHAT_SESSIONS_PAGE_SIZE = 40;

export interface ChatSessionsPage {
    readonly sessions: ChatSessionRow[];
    /** Present when another page exists; pass it back as `cursor`. */
    readonly nextCursor?: string;
}

export function listSessions(options?: {
    archived?: boolean;
    limit?: number;
    cursor?: string;
}): Promise<ChatSessionsPage> {
    const params = new URLSearchParams();
    if (options?.archived) params.set('archived', 'true');
    params.set('limit', String(options?.limit ?? CHAT_SESSIONS_PAGE_SIZE));
    if (options?.cursor) params.set('cursor', options.cursor);
    const query = params.toString();
    return apiFetch(`/api/sessions${query ? `?${query}` : ''}`);
}

/**
 * One thread. `from` is the cached `streamIndex`: the answer then carries only
 * the lines after it. Omit it (or pass a cursor this deploy would not accept)
 * to read the whole thread, which is also what an older agent returns.
 */
export function getSessionHistory(sessionId: string, from?: number): Promise<ChatSessionHistory> {
    const query = from !== undefined && Number.isInteger(from) && from > 0 ? `?from=${from}` : '';
    return apiFetch(`/api/sessions/${sessionId}/history${query}`);
}

/**
 * The thread's title. The agent holds the request until the first turn names the
 * thread, or answers `null` after ~25 s. An agent without the route falls back to
 * one `/history` read; it wrote the title before the turn settled.
 */
export async function waitForSessionTitle(sessionId: string, signal?: AbortSignal): Promise<string | null> {
    try {
        const { title } = await apiFetch<{ title: string | null }>(
            `/api/sessions/${encodeURIComponent(sessionId)}/title?wait=1`,
            { signal },
        );
        return title;
    } catch (error) {
        if (signal?.aborted) throw error;
        const { session } = await getSessionHistory(sessionId);
        return session.title;
    }
}

/** One thread's row, without its events. */
export function getSession(sessionId: string): Promise<{ session: ChatSessionRow }> {
    return apiFetch(`/api/sessions/${encodeURIComponent(sessionId)}`);
}

export interface ContinueSessionResult {
    /** The thread that takes the next message. */
    readonly sessionId: string;
    /** False when the thread had been continued before, e.g. in another tab. */
    readonly created: boolean;
}

/**
 * Opens the thread that goes on from one that no longer takes messages. The
 * agent reads the old thread's text on the new one's first turn. Idempotent.
 */
export function continueSession(sessionId: string): Promise<ContinueSessionResult> {
    return apiFetch(`/api/sessions/${encodeURIComponent(sessionId)}/continue`, { method: 'POST' });
}

export function updateSession(
    sessionId: string,
    patch: { title?: string; isPinned?: boolean; isArchived?: boolean; isBookmarked?: boolean },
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

/**
 * Hides a turn a regenerate replaced from `/history`, shares and search. eve
 * keeps it in durable history, so this is called once the resend is accepted.
 */
export function supersedeTurn(sessionId: string, turnId: string): Promise<{ turnId: string }> {
    return apiFetch(`/api/sessions/${encodeURIComponent(sessionId)}/turns/${encodeURIComponent(turnId)}/supersede`, {
        method: 'POST',
    });
}

function turnFeedbackPath(sessionId: string, turnId: string): string {
    return `/api/sessions/${encodeURIComponent(sessionId)}/turns/${encodeURIComponent(turnId)}/feedback`;
}

/** Rates one assistant reply, replacing any earlier rating of it. A dislike may carry a comment. */
export function setTurnFeedback(
    sessionId: string,
    turnId: string,
    rating: MessageFeedback,
    comment?: string,
): Promise<{ turnId: string; rating: MessageFeedback; comment: string | null }> {
    const body: { rating: MessageFeedback; comment?: string } = { rating };
    if (comment !== undefined) body.comment = comment;
    return apiFetch(turnFeedbackPath(sessionId, turnId), { method: 'PUT', body: JSON.stringify(body) });
}

/** Withdraws a reply's rating. Idempotent. */
export function clearTurnFeedback(sessionId: string, turnId: string): Promise<Record<string, never>> {
    return apiFetch(turnFeedbackPath(sessionId, turnId), { method: 'DELETE' });
}

/** Up to three things the user could say next, for the chips under the last reply. */
export function fetchFollowupSuggestions(sessionId: string): Promise<FollowupSuggestionsResult> {
    return apiFetch(`/api/sessions/${sessionId}/suggestions`, { method: 'POST' });
}

/** One row of the credential provider registry — what a settings form renders from. */
interface CredentialProviderInfo {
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

type SessionControl = 'clear' | 'compact';

/**
 * `/eve/v1/session/:id/{clear,compact}` — framework routes addressed
 * by the durable session id, not under `/api/*`, so they do not use the
 * `{ ok: true, ... }` envelope the read-model routes do. Both `accepted` and
 * `no_active_session` come back as success; the result lands on the open
 * event stream as a context change (`context.started`, then
 * `context.settled` with `kind: "clear"` or `"compaction"`).
 */
async function postSessionControl(action: SessionControl, sessionId: string): Promise<void> {
    const headers = await getAuthHeaders();
    const response = await fetch(`${EVE_HOST}/eve/v1/session/${encodeURIComponent(sessionId)}/${action}`, {
        method: 'POST',
        headers,
    });
    // Carries the server's `code` (`session_not_active`, `session_stranded`, …) like eve's own client errors.
    if (!response.ok) throw new ClientError(response.status, await response.text(), response.headers);
}

export function compactSession(sessionId: string): Promise<void> {
    return postSessionControl('compact', sessionId);
}

export function clearSession(sessionId: string): Promise<void> {
    return postSessionControl('clear', sessionId);
}

/** Snapshot published for a public share link. */
export interface ChatShareRow {
    readonly shareId: string;
    readonly sessionId?: string;
    readonly title: string | null;
    readonly turnIds?: readonly string[];
    readonly modelId?: string | null;
    readonly createdAt: string;
}

export interface ChatShare {
    readonly share: ChatShareRow;
    /** Stream v27 events; the agent converts a snapshot stored before eve 1.0 on read. */
    readonly events: readonly unknown[];
}

/**
 * Publishes a snapshot of the thread (or of `{ turnIds }` only). Omit or pass
 * an empty `turnIds` to share every finished turn — see firefly_agent
 * doc/api.md "Sharing a thread".
 */
export function createShare(sessionId: string, turnIds?: readonly string[]): Promise<{ share: ChatShareRow }> {
    const body = turnIds?.length ? { turnIds } : {};
    return apiFetch(`/api/sessions/${encodeURIComponent(sessionId)}/shares`, {
        method: 'POST',
        body: JSON.stringify(body),
    });
}

/** Unknown or revoked share id — both map to HTTP 404 on the agent. */
export class ShareNotFoundError extends Error {
    constructor(message = 'No such share.') {
        super(message);
        this.name = 'ShareNotFoundError';
    }
}

/**
 * Public read of a share link — no auth. Unknown or revoked ids both 404.
 */
export async function getShare(shareId: string): Promise<ChatShare> {
    const response = await fetch(`${EVE_HOST}/api/shares/${encodeURIComponent(shareId)}`);
    if (response.status === 404) throw new ShareNotFoundError();
    let body: unknown;
    try {
        body = await response.json();
    } catch {
        throw new Error(`Request failed (${response.status})`);
    }

    if (typeof body !== 'object' || body === null || !('ok' in body)) {
        throw new Error(`Request failed (${response.status})`);
    }
    const result = body as ApiResult<ChatShare> | { ok: false; error: string };
    if (!result.ok) throw new Error(result.error);
    return result;
}

/** A published skill the composer offers as a `/name` completion. */
export interface SkillCommand {
    readonly name: string;
    readonly description: string;
    /** Display name from the skill text's opening `# Heading`; absent without one. Plain text. */
    readonly title?: string;
    /** What the skill expects after `/name`; absent when it has none. Plain text. */
    readonly argumentHint?: string;
}

/** The caller's live skills; only `active` ones load from `/name`. */
export async function listSkillCommands(): Promise<SkillCommand[]> {
    const { skills } = await apiFetch<{
        skills: ReadonlyArray<SkillCommand & { readonly status: string }>;
    }>('/api/skills');
    return skills
        .filter((skill) => skill.status === 'active')
        .map(({ name, description, title, argumentHint }) => ({
            name,
            description,
            ...(title ? { title } : {}),
            ...(argumentHint ? { argumentHint } : {}),
        }));
}

// eve's client calls `fetch` itself. A 503 `auth_unavailable` is Firefly
// failing to check the login, not a rejected token, so retry it before eve
// treats the response as a hard failure. Same-origin tests have no `window`.
if (typeof window !== 'undefined') installAuthUnavailableRetry();
