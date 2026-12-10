import { eveApiFetch, eveAuthHeaders, eveHost } from '#/providers/firefly/agent/EveApi.js';

/** `restart` keeps the files on the user's computer; `rebuild` replaces it with a new, empty one. */
export type ChatSandboxResetMode = 'restart' | 'rebuild';

export interface ChatSandboxResetResult {
    /** What was actually done: a restart that joined a running rebuild comes back as `rebuild`. */
    readonly mode: ChatSandboxResetMode;
    /** False when the user had no computer yet; nothing was done and that is not an error. */
    readonly found: boolean;
}

const RESET_PATH = '/api/sandbox/reset';

// The backend gives the stop/delete 90 s and can wait on another reset first.
const RESET_TIMEOUT_MS = 150_000;

/**
 * Whether this agent deployment gives each user one shared computer. An empty body resets nothing:
 * 404 means the route is off, 400 means it is on.
 */
export async function probeChatSandboxReset(): Promise<boolean> {
    const response = await fetch(`${eveHost()}${RESET_PATH}`, {
        method: 'POST',
        headers: { ...(await eveAuthHeaders()), 'Content-Type': 'application/json' },
        body: '{}',
    });
    return response.status === 400;
}

function isRetryableError(error: unknown) {
    // A timeout, or a dropped connection (fetch rejects with TypeError).
    return error instanceof TypeError || (error instanceof DOMException && error.name === 'TimeoutError');
}

function requestReset(mode: ChatSandboxResetMode) {
    return eveApiFetch<ChatSandboxResetResult>(RESET_PATH, {
        method: 'POST',
        body: JSON.stringify({ mode }),
        signal: AbortSignal.timeout(RESET_TIMEOUT_MS),
    });
}

/** Restarts or rebuilds the user's computer; a timed-out or dropped call is sent once more and joins the running reset. */
export async function resetChatSandbox(mode: ChatSandboxResetMode): Promise<ChatSandboxResetResult> {
    try {
        return await requestReset(mode);
    } catch (error) {
        if (!isRetryableError(error)) throw error;
        return requestReset(mode);
    }
}
