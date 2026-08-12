import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { produce } from 'immer';

import { queryClient } from '#/configs/queryClient.js';
import { overrideProviderMethod } from '#/decorators/overrideProviderMethod.js';
import type { Channel, Provider } from '#/providers/types/SocialMedia.js';
import type { ClassType } from '#/types/utility.js';

const METHODS_BE_OVERRIDDEN = ['joinChannel', 'leaveChannel'] as const;

function setJoinStatus(source: SocialSource, channel: Channel, status: boolean) {
    queryClient.setQueriesData<Channel>(
        {
            queryKey: ['channel', channel.source, channel.id],
        },
        (old) => {
            if (!old) return old;

            return produce(old, (draft) => {
                if (draft.id === channel.id && draft.source === channel.source) {
                    draft.isMember = status;
                    if (source === Source.Lens) {
                        draft.membershipStatus = status ? 'joined' : 'join';
                        draft.canJoin = !status;
                        draft.canLeave = status;
                    }
                    draft.followerCount = (draft.followerCount || 0) + (status ? 1 : -1);
                }
                return draft;
            });
        },
    );

    switch (source) {
        case Source.Farcaster:
            queryClient.refetchQueries({ queryKey: ['profiles', source, 'followers-of', channel.id] });
            break;
        case Source.Lens:
            queryClient.refetchQueries({ queryKey: ['profiles', source, 'members-of', channel.id] });
            break;
        case Source.Bsky:
        case Source.Twitter:
            break;
        default:
            safeUnreachable(source);
            break;
    }
}

export function SetQueryDataForJoinChannel(source: SocialSource) {
    return function decorator<T extends ClassType<Provider>>(target: T): T {
        for (const key of METHODS_BE_OVERRIDDEN) {
            overrideProviderMethod(target, key, (method) => {
                const m = method as (channel: Channel) => Promise<boolean>;
                return async (channel: Channel) => {
                    const result = await m?.call(target.prototype, channel);
                    if (!result) return false;

                    setJoinStatus(source, channel, key === 'joinChannel');
                    return result;
                };
            });
        }

        return target;
    };
}
