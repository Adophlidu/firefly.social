import { getAuthHeaders } from '#/lib/auth.js';

interface ChatAccessResponse {
    success: boolean;
    data?: { invitePath?: string | null };
}

/**
 * The caller's chat invite link, or `null` when they may not invite. apps/web
 * serves this iframe on the same origin and resolves the UID from the Firefly
 * token, so only the hard-coded whitelist gets a link.
 */
export async function fetchChatInviteUrl(): Promise<string | null> {
    const headers = await getAuthHeaders();
    if (!headers.Authorization) return null;

    const response = await fetch('/api/chat/access', { headers });
    if (!response.ok) return null;

    const body = (await response.json()) as ChatAccessResponse;
    const invitePath = body.success ? body.data?.invitePath : null;
    return invitePath ? new URL(invitePath, window.location.origin).href : null;
}
