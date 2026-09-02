/**
 * The app's diagnostics sink. Deliberately console-only: apps/dm is a static SPA with no
 * server runtime and no exception-tracker wiring of its own, and every message it emits is a
 * developer-facing breadcrumb rather than a user-visible signal.
 */
const PREFIX = '[dm]';

export const logger = {
    log(message: string, ...args: unknown[]) {
        console.log(`${PREFIX} ${message}`, ...args);
    },
    warn(message: string, ...args: unknown[]) {
        console.warn(`${PREFIX} ${message}`, ...args);
    },
    error(message: string, error?: unknown, ...args: unknown[]) {
        console.error(`${PREFIX} ${message}`, error, ...args);
    },
};
