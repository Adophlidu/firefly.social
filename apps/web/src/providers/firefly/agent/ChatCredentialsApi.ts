import { eveApiFetch } from '#/providers/firefly/agent/EveApi.js';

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

/** The caller's stored third-party API keys (masked) plus the registry the form renders from. */
export function listChatCredentials(): Promise<CredentialsResult> {
    return eveApiFetch('/api/credentials');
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
    return eveApiFetch(`/api/credentials/${encodeURIComponent(provider)}`, {
        method: 'PUT',
        body: JSON.stringify(resumeCallback ? { fields, resumeCallback } : { fields }),
    });
}

/** Immediate revocation — the agent loses the key on its next tool call. Idempotent. */
export function deleteChatCredential(provider: string): Promise<Record<string, never>> {
    return eveApiFetch(`/api/credentials/${encodeURIComponent(provider)}`, { method: 'DELETE' });
}
