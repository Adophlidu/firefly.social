import { runChatSettingsTurn } from '#/providers/firefly/agent/ChatSettingsTurnApi.js';

/**
 * Prompt the Memory settings screen sends when the user is editing one key.
 * The key itself must not change; the model overwrites that key's value only.
 */
export function memoryInstructMessage(text: string, key?: string): string {
    const trimmed = text.trim();
    if (!key) return trimmed;
    return [
        `Update the memory with key "${key}" only.`,
        'Do not rename the key, invent a different key, or change any other memory.',
        "Overwrite this key's value to match the request below.",
        '',
        trimmed,
    ].join('\n');
}

/**
 * Sends one message on a hidden `channel: "memory"` session and waits until
 * that turn settles. The assistant reply is discarded — callers refresh the
 * memory list afterwards. Consumes AI quota like any other turn.
 */
export async function instructChatMemory(
    text: string,
    options: { key?: string; signal?: AbortSignal } = {},
): Promise<void> {
    // Memory settings has no UI for approvals or questions, so a card fails the turn.
    await runChatSettingsTurn(memoryInstructMessage(text, options.key), { channel: 'memory', signal: options.signal });
}
