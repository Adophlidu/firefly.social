import { fetchJson } from '#/helpers/fetchJson.js';
import { getChatAuthHeaders } from '#/libs/ChatSessionsApi.js';
import type { ResponseJson } from '#/types/utility.js';

// The server resolves the caller's UID from the Firefly token, never from the request body.
export async function joinChatWaitlist() {
    const response = await fetchJson<ResponseJson<{ joined: boolean }>>(
        '/api/chat/waitlist',
        { method: 'POST', headers: await getChatAuthHeaders() },
        { noStrictOK: true },
    );
    if (!response.success) throw new Error(response.error.message);
    return response.data;
}
