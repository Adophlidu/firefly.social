import { AsyncStatus, ExploreSwitchType } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useQuery } from '@tanstack/react-query';

import { queryClient } from '#/configs/queryClient.js';
import { STALE_TIMES } from '#/constants/query.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { getExploreSwitchConfigList } from '#/providers/firefly/endpoint/getExploreSwitchConfigList.js';
import { setExploreSwitchConfig } from '#/providers/firefly/endpoint/setExploreSwitchConfig.js';
import type { GetExploreSwitchConfigResponse } from '#/providers/types/Firefly.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

function updateQuery(accountId: string | number, switchType: ExploreSwitchType, status: boolean) {
    queryClient.setQueryData<GetExploreSwitchConfigResponse['data']>(['explore-switch', accountId], (data) => {
        if (!data) return data;
        return {
            ...data,
            list: data.list.map((x) => {
                if (x.title === 'Explore') {
                    return {
                        ...x,
                        list: x.list.map((y) => {
                            if (y.explore_type === switchType) {
                                return { ...y, state: status };
                            }
                            return y;
                        }),
                    };
                }

                return x;
            }),
        };
    });
}

export function useExploreDataSwitchConfig(switchType: ExploreSwitchType, updateStateBeforeApi = false) {
    const { currentProfileSession, status: profileStatus } = useFireflyProfileStore();
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const accountId = currentProfileSession?.profileId;

    const { isLoading, isPending, data } = useQuery({
        queryKey: ['explore-switch', accountId],
        enabled: !!accountId,
        staleTime: STALE_TIMES.HOUR_1,
        queryFn: () => getExploreSwitchConfigList(),
    });

    const [{ loading }, toggleSwitch] = useAsyncFn(
        async (newStatus: boolean) => {
            try {
                if (!accountId) {
                    throw new Error('No firefly account found.');
                }
                if (updateStateBeforeApi) {
                    updateQuery(accountId, switchType, newStatus);
                }
                await setExploreSwitchConfig(ExploreSwitchType.TruthSocial, newStatus);
                if (!updateStateBeforeApi) {
                    updateQuery(accountId, switchType, newStatus);
                }
            } catch (error) {
                if (accountId) {
                    updateQuery(accountId, switchType, !newStatus);
                }
                throw error;
            }
        },
        [switchType, accountId, updateStateBeforeApi],
    );

    const exploreConfig = data?.list.find((x) => x.title === 'Explore');

    return {
        loading: isLoading || loading,
        // False until the session is restored and its config fetched, so `status` is not a premature false.
        settled: hydrated && profileStatus === AsyncStatus.Idle && (!accountId || !isPending),
        status: exploreConfig?.list.find((x) => x.explore_type === switchType)?.state ?? false,
        toggleSwitch,
    };
}
