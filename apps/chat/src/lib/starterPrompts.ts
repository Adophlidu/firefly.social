import type { MessageDescriptor } from '@lingui/core';

/**
 * One blank-chat suggestion, already localized. Plain JSON so the server can
 * decide per user what to recommend. `icon` is a key the client maps to a
 * glyph; unknown keys get a fallback.
 */
export interface StarterPrompt {
    readonly id: string;
    readonly icon: string;
    readonly title: string;
    readonly description: string;
    /** What gets sent when the user picks the card. */
    readonly prompt: string;
}

export interface StarterPromptDescriptor {
    readonly id: string;
    readonly icon: string;
    readonly title: MessageDescriptor;
    readonly description: MessageDescriptor;
    readonly prompt: MessageDescriptor;
}

export const STARTER_PROMPTS_ENDPOINT = '/chat-iframe/api/starter-prompts';

export function localizeStarterPrompts(
    descriptors: readonly StarterPromptDescriptor[],
    i18n: { _: (descriptor: MessageDescriptor) => string },
): StarterPrompt[] {
    return descriptors.map(({ id, icon, title, description, prompt }) => ({
        id,
        icon,
        title: i18n._(title),
        description: i18n._(description),
        prompt: i18n._(prompt),
    }));
}

function isStarterPrompt(value: unknown): value is StarterPrompt {
    if (!value || typeof value !== 'object') return false;
    const record = value as Record<string, unknown>;
    return (['id', 'icon', 'title', 'description', 'prompt'] as const).every(
        (key) => typeof record[key] === 'string' && record[key] !== '',
    );
}

/** Keeps the well-formed entries of a `/api/starter-prompts` response. */
export function parseStarterPrompts(body: unknown): StarterPrompt[] {
    if (!body || typeof body !== 'object') return [];
    const prompts = (body as { prompts?: unknown }).prompts;
    return Array.isArray(prompts) ? prompts.filter(isStarterPrompt) : [];
}

export async function fetchStarterPrompts(locale: string, signal?: AbortSignal): Promise<StarterPrompt[]> {
    const response = await fetch(`${STARTER_PROMPTS_ENDPOINT}?${new URLSearchParams({ locale })}`, { signal });
    if (!response.ok) throw new Error(`Failed to load starter prompts: ${response.status}`);
    return parseStarterPrompts(await response.json());
}
