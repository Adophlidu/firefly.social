/**
 * Queues a gtag command on `dataLayer`. Pushes an `arguments` object exactly like the gtag
 * snippet does: gtag.js ignores plain arrays. Unlike `sendGAEvent` from `@next/third-parties`,
 * it does not need that package's `GoogleAnalytics` to have rendered, so it also works on the
 * `/event/*` shells that init GA themselves.
 */
export function gtag(...args: unknown[]): void;
export function gtag() {
    if (typeof window === 'undefined') return;

    const w = window as Window & { dataLayer?: unknown[] };
    (w.dataLayer ??= []).push(arguments);
}
