import type { SocialSource } from '@dimensiondev/enums';
import { SearchType } from '@dimensiondev/enums';
import { produce } from 'immer';

import { queryClient } from '#/configs/queryClient.js';
import { overrideProviderMethod } from '#/decorators/overrideProviderMethod.js';
import { getSessionFromStorageBySource } from '#/helpers/getSessionFromStorage.js';
import { type Matcher, patchPostQueryData } from '#/helpers/patchPostQueryData.js';
import type { Channel, Provider } from '#/providers/types/SocialMedia.js';
import type { ClassType } from '#/types/utility.js';

function setBlockStatus(source: SocialSource, channelId: string, status: boolean) {
    const matcher: Matcher = (post) => post?.channel?.id === channelId;

    patchPostQueryData(source, matcher, (draft) => {
        if (draft.channel?.id !== channelId) return;

        draft.channel.blocked = status;
    });

    const updater = (old: Channel | undefined) => {
        if (old?.id !== channelId) return old;

        return produce(old, (draft) => {
            draft.blocked = status;
        });
    };

    const profile = getSessionFromStorageBySource(source);

    queryClient.setQueriesData<Channel>({ queryKey: ['channels'] }, updater);
    queryClient.setQueriesData<Channel>({ queryKey: ['search', SearchType.Clubs] }, updater);
    queryClient.setQueryData<Channel>(['channel', source, channelId, profile?.profileId], updater);
    queryClient.setQueryData<Channel>(['suggest-channels', source], updater);
}

const METHODS_BE_OVERRIDDEN = ['blockChannel', 'unblockChannel'] as const;

export function SetQueryDataForBlockChannel(source: SocialSource) {
    return function decorator<T extends ClassType<Provider>>(target: T): T {
        for (const key of METHODS_BE_OVERRIDDEN) {
            overrideProviderMethod(target, key, (method) => async (channelId: string) => {
                const result = await method?.call(target.prototype, channelId);
                if (!result) return false;

                setBlockStatus(source, channelId, key === 'blockChannel');
                return result;
            });
        }

        return target;
    };
}
