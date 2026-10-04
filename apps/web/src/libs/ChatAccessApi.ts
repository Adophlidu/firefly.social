import { fetchJson } from '#/helpers/fetchJson.js';
import { getChatAuthHeaders } from '#/libs/ChatSessionsApi.js';
import type { ResponseJson } from '#/types/utility.js';

// The server resolves the caller's UID from the Firefly token, never from the request body.

export async function getChatAccess() {
    const response = await fetchJson<ResponseJson<{ whitelisted: boolean; invitePath: string | null }>>(
        '/api/chat/access',
        { headers: await getChatAuthHeaders() },
        { noStrictOK: true },
    );
    if (!response.success) throw new Error(response.error.message);
    return response.data;
}

export async function acceptChatInvite(inviterUid: string, inviteeFid?: string) {
    const response = await fetchJson<ResponseJson<{ inviteeUid: string }>>(
        '/api/chat/invites',
        {
            method: 'POST',
            headers: await getChatAuthHeaders(),
            body: JSON.stringify({ inviterUid, inviteeFid }),
        },
        { noStrictOK: true },
    );
    if (!response.success) throw new Error(response.error.message);
    return response.data;
}
