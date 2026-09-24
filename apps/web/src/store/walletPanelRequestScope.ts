import { useGlobalState } from '#/store/useGlobalStore.js';

/**
 * Run a wallet request and, when it settles, close the Firefly wallet panel if the
 * request is what opened it. A panel the user had already opened stays open.
 * `run` receives whether the panel was open when the request started.
 */
export async function withWalletPanelRequestScope<T>(run: (scope: { wasOpen: boolean }) => Promise<T>): Promise<T> {
    const wasOpen = useGlobalState.getState().fireflyWalletIsOpen;
    try {
        return await run({ wasOpen });
    } finally {
        if (!wasOpen && useGlobalState.getState().fireflyWalletIsOpen) {
            useGlobalState.getState().updateFireflyWalletIsOpen(false);
        }
    }
}

/**
 * Call `onDismiss` when the wallet panel goes from open to closed (the user
 * collapsing it), and not on any other store update. Returns the unsubscribe.
 */
export function subscribeToWalletPanelDismiss(onDismiss: () => void): () => void {
    return useGlobalState.subscribe((state, prev) => {
        if (prev.fireflyWalletIsOpen && !state.fireflyWalletIsOpen) onDismiss();
    });
}
