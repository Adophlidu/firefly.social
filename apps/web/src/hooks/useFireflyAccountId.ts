import { AsyncStatus } from '@dimensiondev/enums';

import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

export function useFireflyAccountId() {
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const status = useFireflyProfileStore.use.status();
    const currentProfileSession = useFireflyProfileStore.use.currentProfileSession();
    // Keep the id out of query keys until the persisted session has resumed, so the hydration
    // render uses the same (anonymous) key the server rendered with. Unlike useMounted this is
    // false only for the server/hydration render; client mounts after hydration read the id
    // on their first render.
    return hydrated && status === AsyncStatus.Idle ? currentProfileSession?.profileId : undefined;
}
