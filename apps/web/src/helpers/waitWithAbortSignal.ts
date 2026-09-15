/** Cancel a caller's wait without cancelling work shared with other callers. */
export function waitWithAbortSignal<T>(task: Promise<T>, signal?: AbortSignal | null): Promise<T> {
    if (!signal) return task;
    return new Promise((resolve, reject) => {
        const onAbort = () => reject(signal.reason);
        if (signal.aborted) onAbort();
        else signal.addEventListener('abort', onAbort, { once: true });
        // Observe both outcomes even when already aborted, so the shared task cannot reject unhandled.
        void task.then(
            (value) => {
                signal.removeEventListener('abort', onAbort);
                resolve(value);
            },
            (error) => {
                signal.removeEventListener('abort', onAbort);
                reject(error);
            },
        );
    });
}
