import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { produce } from 'immer';

import { queryClient } from '#/configs/queryClient.js';
import { overrideProviderMethod } from '#/decorators/overrideProviderMethod.js';
import type { FireflyWallet } from '#/providers/firefly/Wallet.js';
import type { FireflyWalletConnection } from '#/providers/types/Firefly.js';
import type { ClassType } from '#/types/utility.js';

const METHODS_BE_OVERRIDDEN_FOR_REPORT = ['reportAndDeleteWallet'] as const;

function deleteWalletsFromQueryData(address: string) {
    queryClient.setQueriesData<
        Record<'connected' | 'related' | 'solanaConnections' | 'evmConnections', FireflyWalletConnection[]>
    >(
        {
            queryKey: ['allConnections'],
        },
        (old) => {
            if (!old) return old;
            return produce(old, (draft) => {
                draft.connected = draft.connected?.filter((x) => !isSameAddress(x.address, address));
                draft.related = draft.related?.filter((x) => !isSameAddress(x.address, address));
                draft.evmConnections = draft.evmConnections?.filter((x) => !isSameAddress(x.address, address));
                draft.solanaConnections = draft.solanaConnections?.filter((x) => !isSameAddress(x.address, address));
            });
        },
    );
}

export function SetQueryDataForReportAndDeleteWallet() {
    return function decorator<T extends ClassType<FireflyWallet>>(target: T): T {
        for (const key of METHODS_BE_OVERRIDDEN_FOR_REPORT) {
            overrideProviderMethod(target, key, (method) => {
                const m = method as (
                    options: Parameters<FireflyWallet['reportAndDeleteWallet']>[0],
                    reason: string,
                ) => ReturnType<FireflyWallet[typeof key]>;
                return async (connection: FireflyWalletConnection, reason: string) => {
                    const result = await m.call(target.prototype, connection, reason);
                    deleteWalletsFromQueryData(connection.address);
                    return result;
                };
            });
        }

        return target;
    };
}
