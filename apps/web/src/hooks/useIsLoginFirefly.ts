import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

export function useIsLoginFirefly() {
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const currentProfileSession = useFireflyProfileStore.use.currentProfileSession();
    // The persisted session restores from localStorage before hydration; trusting it on the
    // hydration render swaps whole SSR subtrees (React #418). The server snapshot keeps that
    // render logged-out, while later client mounts read the session on their first render.
    // The session is trusted as-is once persist hydration is done: connect and account-switch
    // set status Pending across a network request, and reporting logged-out mid-flow would
    // swap settings/wallet UI and unmount FireflyWallet.
    return hydrated ? !!currentProfileSession : false;
}
