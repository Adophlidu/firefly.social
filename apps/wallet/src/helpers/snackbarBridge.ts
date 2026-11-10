import type { OptionsObject, SnackbarKey, SnackbarMessage, useSnackbar } from '@dimensiondev/ui/Snackbar';

export type SnackbarHandle = ReturnType<typeof useSnackbar>;

export interface BridgedSnackbarOptions extends OptionsObject {
    /**
     * Stable, caller-owned identifier. Enqueueing twice with the same id replaces the
     * previous snackbar, and `closeBridgedSnackbar(toastId)` dismisses it.
     */
    toastId?: string;
}

/**
 * Mirrors the `autoHideDuration` the wallet mounts `SnackbarProvider` with in
 * `routes/__root.tsx`, and has to be kept in sync with it by hand: the provider never
 * reports back when its own timer fires, so the bridge ages its bookkeeping out on the
 * same schedule instead.
 */
const PROVIDER_AUTO_HIDE_DURATION = 4000;

/**
 * Upper bound on the pre-mount replay queue. The wallet renders through Nitro, where this
 * module is process-wide rather than per-request, so an unbounded queue would accumulate
 * every call made while no provider is mounted. Past the cap the *oldest* task is
 * dropped: a stale message nobody is waiting for any more matters less than the newest
 * one, which is the call the user just triggered.
 */
const MAX_PENDING_TASKS = 50;

let handle: SnackbarHandle | null = null;
/** Calls made before the provider mounts, replayed in order once it does. */
let pendingTasks: Array<(handle: SnackbarHandle) => void> = [];
/** Maps a caller-owned toast id to the internal key the provider handed back. */
const walletToastIds = new Map<string, SnackbarKey>();
/** Cleanup timers that drop an auto-hiding entry from `walletToastIds` once it is gone. */
const walletToastTimers = new Map<string, ReturnType<typeof setTimeout>>();
let autoToastIdSeed = 0;

function nextAutoToastId(): string {
    autoToastIdSeed += 1;
    return `wallet-snackbar-${autoToastIdSeed}`;
}

function clearToastTimer(toastId: string): void {
    const timer = walletToastTimers.get(toastId);
    if (timer === undefined) return;
    clearTimeout(timer);
    walletToastTimers.delete(toastId);
}

function forgetToast(toastId: string): void {
    clearToastTimer(toastId);
    walletToastIds.delete(toastId);
}

function forgetAllToasts(): void {
    for (const timer of walletToastTimers.values()) clearTimeout(timer);

    walletToastTimers.clear();
    walletToastIds.clear();
}

function runWithSnackbar(task: (handle: SnackbarHandle) => void): void {
    if (handle) {
        task(handle);
        return;
    }

    pendingTasks.push(task);
    if (pendingTasks.length > MAX_PENDING_TASKS) pendingTasks.shift();
}

/** Called by `SnackbarBridge` so module-level helpers can reach the mounted provider. */
export function setSnackbarHandle(next: SnackbarHandle | null): void {
    handle = next;
    if (!next) return;

    const tasks = pendingTasks;
    pendingTasks = [];

    for (const task of tasks) task(next);
}

/** Enqueue a snackbar, replacing the one that already owns the same `toastId`. */
export function enqueueBridgedSnackbar(message: SnackbarMessage, options: BridgedSnackbarOptions = {}): string {
    const { toastId, ...snackbarOptions } = options;
    const id = toastId ?? nextAutoToastId();

    runWithSnackbar((snackbar) => {
        // Only a caller-owned id ever reaches `closeBridgedSnackbar`, so only those are
        // tracked; a generated id nobody holds would just sit in the map for good.
        if (toastId === undefined) {
            snackbar.enqueueSnackbar(message, snackbarOptions);
            return;
        }

        const previous = walletToastIds.get(toastId);
        if (previous) snackbar.closeSnackbar(previous);
        clearToastTimer(toastId);
        walletToastIds.set(toastId, snackbar.enqueueSnackbar(message, snackbarOptions));

        // An auto-hiding snackbar leaves on the provider's own timer without telling
        // anyone, so age the mapping out on the same schedule. Closing an id the provider
        // has already dropped is a no-op, so expiring a frame early is harmless.
        if (snackbarOptions.autoHide === false) return;
        const duration = snackbarOptions.duration ?? PROVIDER_AUTO_HIDE_DURATION;
        walletToastTimers.set(
            toastId,
            setTimeout(() => forgetToast(toastId), duration),
        );
    });

    return id;
}

/** Whether a snackbar owning `toastId` is on screen (an auto-hiding one counts until its timer runs out). */
export function hasBridgedSnackbar(toastId: string): boolean {
    return walletToastIds.has(toastId);
}

/** Dismiss the snackbar owning `toastId`. Unknown ids are ignored, matching the previous toast API. */
export function closeBridgedSnackbar(toastId: string): void {
    runWithSnackbar((snackbar) => {
        const key = walletToastIds.get(toastId);
        if (!key) return;
        forgetToast(toastId);
        snackbar.closeSnackbar(key);
    });
}

/** Dismiss by the provider's internal key — used from inside rendered snackbar content. */
export function closeSnackbarByKey(key: SnackbarKey): void {
    runWithSnackbar((snackbar) => {
        for (const [toastId, mapped] of walletToastIds) {
            if (mapped === key) forgetToast(toastId);
        }

        snackbar.closeSnackbar(key);
    });
}

/** Dismiss every snackbar currently on screen. */
export function closeAllBridgedSnackbars(): void {
    runWithSnackbar((snackbar) => {
        forgetAllToasts();
        snackbar.closeAllSnackbars();
    });
}

/** Test-only: drop the handle, the replay queue, the id map and its pending timers. */
export function resetSnackbarBridge(): void {
    handle = null;
    pendingTasks = [];
    forgetAllToasts();
    autoToastIdSeed = 0;
}
