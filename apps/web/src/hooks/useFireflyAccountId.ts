import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

export function useFireflyAccountId() {
    return useFireflyProfileStore().currentProfileSession?.profileId;
}
