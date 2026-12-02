'use client';

import { SOCIAL_DISCOVER_SOURCE_LOGIN_REQUIRED, SORTED_SOCIAL_SOURCES } from '@dimensiondev/constants/computed';
import type { SocialDiscoverSource, SocialSource } from '@dimensiondev/enums';
import { HomeTab } from '@dimensiondev/enums';
import { FilterIcon } from '@dimensiondev/icons/FilterIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';

import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { TypeFilter } from '#/components/TypeFilter/index.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { useHomePostSourceParams } from '#/hooks/useHomeFeedParams.js';
import { useSocialDiscoverSourcesWithWhitelist } from '#/hooks/useSocialDiscoverSourcesWithWhitelist.js';
import { capturePostPlatformFilterTabEvent } from '#/providers/telemetry/captureFilterTabEvent.js';

interface Props {
    tab: HomeTab;
}

export function DiscoverFilter({ tab }: Props) {
    const sources = useSocialDiscoverSourcesWithWhitelist(tab);
    const { selectedSources, setSelectedSources } = useHomePostSourceParams(tab, sources);
    const profilesAll = useCurrentProfilesAll();

    return (
        <Popover className="relative flex items-center justify-center">
            <Tooltip content={<Trans>Filter</Trans>} placement="top">
                <PopoverButton
                    aria-label={t`Filter`}
                    className="rounded p-2 outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                >
                    <FilterIcon width={24} height={24} />
                </PopoverButton>
            </Tooltip>
            <PopoverPanel
                className="absolute right-0 top-10 z-50 flex min-w-[220px] flex-col gap-2 rounded-lg bg-lightBottom text-main shadow-lightS3 dark:bg-darkBottom"
                transition
                portal={false}
            >
                {({ close }) => {
                    const sortedSources = [...sources].sort((a, b) => {
                        const aLogin = !!profilesAll[a]?.profileId;
                        const bLogin = !!profilesAll[b]?.profileId;
                        if (aLogin !== bLogin) return aLogin ? -1 : 1;
                        const rank = (s: SocialSource) => {
                            const i = SORTED_SOCIAL_SOURCES.indexOf(s);
                            return i === -1 ? SORTED_SOCIAL_SOURCES.length : i;
                        };
                        return rank(a) - rank(b);
                    });
                    const options = sortedSources.map((source) => {
                        const isLogin = !!profilesAll[source]?.profileId;
                        const loginRequest =
                            HomeTab.Following === tab || SOCIAL_DISCOVER_SOURCE_LOGIN_REQUIRED.includes(source);

                        return {
                            value: source,
                            icon: <SocialSourceIcon source={source} size={20} mono className="text-current" />,
                            label: resolveSourceName(source),
                            signInAction: loginRequest && !isLogin,
                            onSignIn: () => {
                                close();
                                openLoginModalWithGuard({
                                    source,
                                });
                            },
                        };
                    });
                    return (
                        <div className="flex flex-col p-4">
                            <TypeFilter
                                multiple
                                title={<Trans>Platform filter</Trans>}
                                options={options}
                                selectedOptions={selectedSources}
                                onOptionsChange={(
                                    platforms: SocialDiscoverSource[],
                                    newSource?: SocialDiscoverSource,
                                ) => {
                                    setSelectedSources(platforms);

                                    if (newSource) {
                                        capturePostPlatformFilterTabEvent('home', newSource);
                                    }
                                }}
                            />
                        </div>
                    );
                }}
            </PopoverPanel>
        </Popover>
    );
}
