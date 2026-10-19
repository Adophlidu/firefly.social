import { EMPTY_LIST } from '@dimensiondev/constants';
import { SORTED_CHANNEL_SOURCES } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { useQuery } from '@tanstack/react-query';
import { uniqBy } from 'lodash-es';

import { FF_GARDEN_CHANNEL, HOME_CHANNEL, HOME_CLUB } from '#/constants/channel.js';
import { FAKE_REFRESH_TOKEN } from '#/constants/lens.js';
import { getSearchPlaceholderData, isSearchKeywordContinuation } from '#/helpers/getSearchPlaceholderData.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { applyOptimisticLensChannelMemberships } from '#/providers/lens/applyOptimisticLensChannelMembership.js';
import { formatLensChannelFromGroup } from '#/providers/lens/formatLensChannel.js';
import { fetchOrbLensClubs, searchOrbLensClubs } from '#/providers/lens/getOrbLensClubs.js';
import { GroupsOrderBy, PageSize } from '#/providers/lens/lensEnums.js';
import { fetchLensGroups } from '#/providers/lens/lensGroupApi.js';
import type { LensSession } from '#/providers/lens/Session.js';
import type { Channel } from '#/providers/types/SocialMedia.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';

interface SearchExtraOptions {
    hasRedPacket: boolean;
    isOrb: boolean;
    profileId?: string;
    selectedChannel?: Channel | null;
}

const PROFILE_CHANNELS_LIMIT = 10;

async function fetchLensManagedClubs(profileId: string | undefined, includeOwners: boolean) {
    if (!profileId) return EMPTY_LIST as Channel[];

    const result = await fetchLensGroups({
        pageSize: PageSize.Fifty,
        orderBy: GroupsOrderBy.LatestFirst,
        filter: {
            managedBy: {
                address: safeEvmAddress(profileId),
                includeOwners,
            },
        },
    });

    return applyOptimisticLensChannelMemberships(
        result.items
            .filter((group) => !includeOwners || isSameEthereumAddress(group.owner, profileId))
            .map(formatLensChannelFromGroup),
        profileId,
    );
}

async function fetchLensJoinedClubs(profileId?: string) {
    if (!profileId) return EMPTY_LIST as Channel[];

    const result = await fetchLensGroups({
        pageSize: PageSize.Fifty,
        orderBy: GroupsOrderBy.LatestFirst,
        filter: {
            member: safeEvmAddress(profileId),
        },
    });
    return applyOptimisticLensChannelMemberships(result.items.map(formatLensChannelFromGroup), profileId);
}

async function searchLensClubsFromLens(keyword: string, profileId?: string) {
    const result = await fetchLensGroups({
        pageSize: PageSize.Fifty,
        orderBy: GroupsOrderBy.LatestFirst,
        filter: {
            searchQuery: keyword,
        },
    });
    return applyOptimisticLensChannelMemberships(result.items.map(formatLensChannelFromGroup), profileId);
}

function orderLensClubs({
    selectedChannel,
    ownedClubs,
    adminClubs,
    joinedClubs,
}: {
    selectedChannel?: Channel | null;
    ownedClubs: Channel[];
    adminClubs: Channel[];
    joinedClubs: Channel[];
}) {
    const channels: Channel[] = [];
    const seen = new Set<string>();

    const add = (channel: Channel | null | undefined) => {
        if (!channel || channel.unavailable) return;
        const key = channel.id.toLowerCase();
        if (seen.has(key)) return;
        channels.push(channel);
        seen.add(key);
    };

    add(HOME_CLUB);
    if (selectedChannel?.id !== HOME_CLUB.id) add(selectedChannel);
    ownedClubs.forEach(add);
    adminClubs.forEach(add);
    joinedClubs.forEach(add);

    return channels;
}

async function searchChannels(
    source: SocialSource,
    keyword: string,
    { hasRedPacket, isOrb, profileId, selectedChannel }: SearchExtraOptions,
) {
    const provider = resolveSocialMediaProvider(source);
    if (source === Source.Lens && keyword) {
        const results = await Promise.allSettled([
            searchOrbLensClubs(keyword, profileId),
            searchLensClubsFromLens(keyword, profileId),
        ]);
        return uniqBy(
            results.flatMap((x) => (x.status === 'fulfilled' ? x.value : EMPTY_LIST)).filter((x) => !x.unavailable),
            (x) => x.id.toLowerCase(),
        );
    }

    if (source === Source.Lens && !keyword) {
        const [orbAdminClubs, orbJoinedClubs, lensOwnedClubs, lensAdminClubs, lensJoinedClubs] =
            await Promise.allSettled([
                isOrb ? fetchOrbLensClubs('MY_ADMIN_CLUBS', profileId) : EMPTY_LIST,
                isOrb ? fetchOrbLensClubs('MY_CLUBS', profileId) : EMPTY_LIST,
                fetchLensManagedClubs(profileId, true),
                fetchLensManagedClubs(profileId, false),
                fetchLensJoinedClubs(profileId),
            ]);

        return orderLensClubs({
            selectedChannel,
            ownedClubs: lensOwnedClubs.status === 'fulfilled' ? lensOwnedClubs.value : EMPTY_LIST,
            adminClubs: [
                ...(orbAdminClubs.status === 'fulfilled' ? orbAdminClubs.value : EMPTY_LIST),
                ...(lensAdminClubs.status === 'fulfilled' ? lensAdminClubs.value : EMPTY_LIST),
            ],
            joinedClubs: [
                ...(orbJoinedClubs.status === 'fulfilled' ? orbJoinedClubs.value : EMPTY_LIST),
                ...(lensJoinedClubs.status === 'fulfilled' ? lensJoinedClubs.value : EMPTY_LIST),
            ],
        });
    }

    if (!keyword && profileId) {
        const isFarcaster = source === Source.Farcaster;
        const promises: Array<Promise<Channel[]>> = [];
        const commonChannelsPromise = provider
            .getChannelsByProfileId(
                profileId,
                createIndicator(undefined, undefined, source === Source.Farcaster ? PROFILE_CHANNELS_LIMIT : undefined),
            )
            .then((channels) => (isFarcaster ? channels.data : channels.data.filter((x) => !x.unavailable)));
        promises.push(commonChannelsPromise);

        if (isFarcaster) {
            promises.push(provider.discoverChannels().then((x) => x.data));
            if (hasRedPacket) {
                promises.unshift(
                    Promise.resolve().then(async () => {
                        const followerCount = (await provider.getChannelById(FF_GARDEN_CHANNEL.id)).followerCount;
                        return [{ ...FF_GARDEN_CHANNEL, followerCount }];
                    }),
                );
            }
            promises.unshift(Promise.resolve([HOME_CHANNEL]));
        }
        const results = await Promise.allSettled(promises);
        const channels = results.flatMap((x) => (x.status === 'fulfilled' ? x.value : []));
        return uniqBy(channels, (x) => x.id);
    }
    const response = await provider.searchChannels(keyword);
    return response.data.filter((x) => !x.unavailable);
}

export function useSearchChannels(
    keyword: string,
    source: SocialSource,
    hasRedPacket: boolean,
    selectedChannel?: Channel | null,
) {
    const debouncedKeyword = useDebouncedValue(keyword, 300);
    const profilesAll = useCurrentProfilesAll();
    const profileIds = SORTED_CHANNEL_SOURCES.map((x) => profilesAll[x]?.profileId);
    const currentLensSession = useLensProfileStore.use.currentProfileSession() as LensSession | null;
    const isOrb = currentLensSession?.refreshToken === FAKE_REFRESH_TOKEN;

    const query = useQuery({
        meta: { search: debouncedKeyword },
        placeholderData: (previousData, previousQuery) =>
            getSearchPlaceholderData(debouncedKeyword, previousData, previousQuery),
        queryKey: ['search-channels', source, debouncedKeyword, profileIds, hasRedPacket, selectedChannel?.id, isOrb],
        queryFn: async () => {
            return searchChannels(source, debouncedKeyword, {
                hasRedPacket,
                isOrb,
                profileId: profilesAll[source]?.profileId,
                selectedChannel,
            });
        },
    });

    const canUseSearchData = keyword === debouncedKeyword || isSearchKeywordContinuation(keyword, debouncedKeyword);

    return {
        ...query,
        data: canUseSearchData ? query.data : undefined,
        isSearchPending: !canUseSearchData || query.isFetching,
    };
}
