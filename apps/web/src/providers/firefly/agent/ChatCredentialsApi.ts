import { FireflyAuthClient } from '@dimensiondev/auth';

// Called straight against the eve backend from the browser (same as apps/chat's
// src/lib/api.ts), not through an apps/web proxy route: the eve `/api/*` channel
// allows this origin in EVE_ALLOWED_ORIGINS and echoes CORS for GET/PUT/DELETE
// with authorization + content-type, so a direct call needs no server hop.
const EVE_HOST = process.env.NEXT_PUBLIC_EVE_HOST ?? 'https://dev-agent.firefly.land';

// A separate client instance from apps/chat's own (and from apps/web's SessionHolder),
// same pattern already used in ChatSessionsApi: `mode: 'web'` reads the shared
// `firefly-state` localStorage session used across every firefly.social/* sub-site.
const fireflyAuthClient = new FireflyAuthClient({ mode: 'web' });

async function getAuthHeaders(): Promise<Record<string, string>> {
    const token = await fireflyAuthClient.getAccessToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
}

/** One row of the credential provider registry — what the modal's form renders from. */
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

/** The caller's stored third-party API keys (masked) plus the registry the form renders from. */
export function listChatCredentials(): Promise<CredentialsResult> {
    return apiFetch('/api/credentials');
}

/**
 * Stores or replaces one provider's whole field set. `PUT` is atomic — the
 * fields sent are the fields kept. `resumeCallback` is a bind card's
 * `authorization.url` value, passed back verbatim so the agent resumes the
 * turn that parked for these keys.
 */
export function putChatCredential(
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
export function deleteChatCredential(provider: string): Promise<Record<string, never>> {
    return apiFetch(`/api/credentials/${encodeURIComponent(provider)}`, { method: 'DELETE' });
}
