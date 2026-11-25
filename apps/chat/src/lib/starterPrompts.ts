import type { MessageDescriptor } from '@lingui/core';

/**
 * One blank-chat suggestion, already localized. Plain JSON so the server can
 * decide per user what to recommend. `icon` is a key the client maps to a
 * Firefly glyph, a chain tile or a brand mark. Unknown keys get a fallback.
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

const STARTER_PROMPTS_ENDPOINT = '/chat-iframe/api/starter-prompts';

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

/** How long one ordering of the starter prompts stays put. */
export const STARTER_PROMPTS_ROTATION_MS = 10 * 60 * 1000;

const RANDOM_MODULUS = 2147483647;

/**
 * Small seeded PRNG (Park-Miller), so every request in the same window gets
 * the same order. Plain arithmetic stays exact in doubles; a few warm-up
 * steps decorrelate consecutive window seeds.
 */
function createRandom(seed: number) {
    let state = (Math.abs(Math.floor(seed)) % (RANDOM_MODULUS - 1)) + 1;
    const next = () => {
        state = (state * 16807) % RANDOM_MODULUS;
        return (state - 1) / (RANDOM_MODULUS - 1);
    };
    for (let step = 0; step < 8; step += 1) next();
    return next;
}

/**
 * Picks `count` prompts in an order that depends only on the 10-minute window
 * `now` falls in: users opening the chat at different times see different
 * suggestions, and the order changes every window.
 */
export function rotateStarterPrompts<T>(items: readonly T[], now: number, count = items.length): T[] {
    const random = createRandom(Math.floor(now / STARTER_PROMPTS_ROTATION_MS));
    const shuffled = [...items];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(random() * (index + 1));
        [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
    }
    return shuffled.slice(0, count);
}

/** Seconds until the current rotation window ends, for `Cache-Control`. */
export function getStarterPromptsRotationTtl(now: number): number {
    return Math.max(1, Math.ceil((STARTER_PROMPTS_ROTATION_MS - (now % STARTER_PROMPTS_ROTATION_MS)) / 1000));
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

/**
 * One page of `size` suggestions for the mini window's list, which swaps pages instead of
 * scrolling. `page` wraps around, and a short last page is topped up from the start.
 */
export function pickStarterPromptPage<T>(items: readonly T[], page: number, size: number): T[] {
    if (items.length <= size) return [...items];
    const start = (page * size) % items.length;
    return Array.from({ length: size }, (_, offset) => items[(start + offset) % items.length]);
}
