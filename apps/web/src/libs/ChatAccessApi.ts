import { fetchJson } from '#/helpers/fetchJson.js';
import { getChatAuthHeaders } from '#/libs/ChatSessionsApi.js';
import type { ResponseJson } from '#/types/utility.js';

// The server resolves the caller's UID from the Firefly token, never from the request body.

async function requestChatAccessApi<T>(url: string, init?: RequestInit) {
    const response = await fetchJson<ResponseJson<T>>(
        url,
        { ...init, headers: await getChatAuthHeaders() },
        { noStrictOK: true },
    );
    if (!response.success) throw new Error(response.error.message);
    return response.data;
}

export function getChatAccess() {
    return requestChatAccessApi<{ whitelisted: boolean }>('/api/chat/access');
}

export function redeemChatInviteCode(code: string) {
    return requestChatAccessApi<{ redeemed: boolean }>('/api/chat/invite-codes/redeem', {
        method: 'POST',
        body: JSON.stringify({ code }),
    });
}

export function joinChatWaitlist() {
    return requestChatAccessApi<{ joined: boolean }>('/api/chat/waitlist', { method: 'POST' });
}
