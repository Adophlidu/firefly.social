const openPrompts = new Set<Promise<unknown>>();
let lastClosedAt = 0;

/**
 * Marks a modal that waits on the user's answer (`prompt` settles when it closes), so a caller
 * with a deadline can tell "the user is still deciding" from "the work is stuck".
 */
export function trackUserPrompt<T>(prompt: Promise<T>): Promise<T> {
    openPrompts.add(prompt);
    const release = () => {
        openPrompts.delete(prompt);
        lastClosedAt = Date.now();
    };
    prompt.then(release, release);
    return prompt;
}

/** Resolves once every prompt open right now has closed; null when none is open. */
export function waitForOpenUserPrompts(): Promise<void> | null {
    if (!openPrompts.size) return null;
    return Promise.allSettled([...openPrompts]).then(() => undefined);
}

/** When the last tracked prompt closed (epoch ms), 0 when none has. */
export function getLastUserPromptClosedAt() {
    return lastClosedAt;
}
