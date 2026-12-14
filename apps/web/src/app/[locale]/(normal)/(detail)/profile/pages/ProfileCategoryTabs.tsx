'use client';

import {
    LOGIN_SORTED_PROFILE_TAB_TYPE,
    SORTED_PROFILE_TAB_TYPE,
    WEB_WALLET_PROFILE_TAB_TYPES,
} from '@dimensiondev/constants/computed';
import { VITALIK_ADDRESS } from '@dimensiondev/constants/static';
import type { ProfilePageSource } from '@dimensiondev/enums';
import {
    ExploreSwitchType,
    NetworkType,
    SocialProfileCategory,
    Source,
    WalletProfileCategory,
} from '@dimensiondev/enums';
import { UnderlineTab, UnderlineTabs } from '@dimensiondev/ui/UnderlineTabs';
import { getAddressType } from '@dimensiondev/web3/utils/getAddressType';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { Trans } from '@lingui/react/macro';
import { type ReactNode, useContext, useMemo } from 'react';

import { ActivitiesFilter } from '#/components/HomeTab/ActivitiesFilter.js';
import { Link } from '#/components/Link.js';
import { TradesTypeFilter } from '#/components/Transactions/TradesTypeFilter.js';
import { ToggleEnableButton } from '#/components/TrumpTruthSocial/ToggleEnableButton.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { TRUMP_TWITTER_PROFILE } from '#/constants/mentions.js';
import { ProfileContext } from '#/contexts/ProfileContext.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { isSameFireflyIdentity } from '#/helpers/isSameFireflyIdentity.js';
import { useRenaissUser } from '#/hooks/cards/useRenaissUser.js';
import { useCurrentFireflyProfilesAll } from '#/hooks/useCurrentFireflyProfiles.js';
import { useExploreDataSwitchConfig } from '#/hooks/useExploreDataSwitchConfig.js';
import {
    captureProfileTabClick,
    captureProfileTabClickSimple,
    type ProfileTabType,
} from '#/providers/telemetry/captureProfileTabEvent.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { ActivitiesFilterNamespace } from '#/store/useActivitiesFilterStore.js';
import { TradesFilterNamespace } from '#/store/useTradesTypeFilterStore.js';

const mapCategoryToTabType = (
    cat: SocialProfileCategory | WalletProfileCategory,
    src: ProfilePageSource,
): ProfileTabType | undefined => {
    if (cat === SocialProfileCategory.TruthSocial) return undefined;
    if (cat === WalletProfileCategory.Prediction) return 'Prediction';

    // Special case: Farcaster uses 'Cast' instead of 'Feed'
    if (src === Source.Farcaster && cat === SocialProfileCategory.Feed) return 'Cast';

    // Map SocialProfileCategory (lowercase enum values like 'feed') to ProfileTabType (PascalCase like 'Feed')
    switch (cat) {
        case SocialProfileCategory.Feed:
            return 'Feed';
        case SocialProfileCategory.Replies:
            return 'Replies';
        case SocialProfileCategory.Media:
            return 'Media';
        case SocialProfileCategory.Collected:
            return 'Collected';
        case SocialProfileCategory.Likes:
            return 'Likes';
        case SocialProfileCategory.Channels:
            return 'Channels';
        default:
            return cat as unknown as ProfileTabType;
    }
};

export function ProfileCategoryTabs({
    source,
    id,
    category,
}: {
    source: ProfilePageSource;
    id: string;
    category: WalletProfileCategory | SocialProfileCategory;
}) {
    const { status } = useExploreDataSwitchConfig(ExploreSwitchType.TruthSocial);
    const currentProfiles = useCurrentFireflyProfilesAll();
    const { identity: cachedIdentity, refreshedSocialProfile } = useContext(ProfileContext);
    const isWalletSource = source === Source.Wallet || source === Source.WalletMix;
    const resolvedId = isWalletSource && cachedIdentity?.id ? cachedIdentity.id : id;
    // A Lens custom-namespace account is identified by address, never by the URL route id.
    const lensAddress = source === Source.Lens ? refreshedSocialProfile?.profileId : undefined;
    const isCurrentProfile = currentProfiles.some(
        (x) =>
            isSameFireflyIdentity(x.identity, { id: resolvedId, source }) ||
            (!!lensAddress && isSameFireflyIdentity(x.identity, { id: lensAddress, source })),
    );

    const tabTitles: Partial<Record<WalletProfileCategory, ReactNode>> = useMemo(
        () => ({
            [WalletProfileCategory.Activities]: <Trans>Activities</Trans>,
            [WalletProfileCategory.Transactions]: <Trans>Trades</Trans>,
            [WalletProfileCategory.Prediction]: <Trans>Predictions</Trans>,
            [WalletProfileCategory.Cards]: <Trans>Collections</Trans>,
        }),
        [],
    );

    const addressType = getAddressType(resolvedId, false);
    // The Collections tab stays hidden until the wallet is known to have a Renaiss account, except
    // when it is the open tab (a direct link), so the active tab never disappears. Never shown (and
    // never looked up) while the Cards feature flag is off.
    const { hasAccount } = useRenaissUser(FEATURE_FLAGS.cards && isWalletSource ? resolvedId : null);
    const showCollectionsTab = FEATURE_FLAGS.cards && (hasAccount || category === WalletProfileCategory.Cards);
    const categories = useMemo(() => {
        if (isWalletSource) {
            const tabs =
                addressType === NetworkType.Solana
                    ? WEB_WALLET_PROFILE_TAB_TYPES.solana
                    : WEB_WALLET_PROFILE_TAB_TYPES.ethereum;
            return tabs
                .filter((type) => type !== WalletProfileCategory.Cards || showCollectionsTab)
                .map((type) => ({ type, title: tabTitles[type] }));
        }

        return [
            {
                type: SocialProfileCategory.Feed,
                title: source === Source.Farcaster ? <Trans>Casts</Trans> : <Trans>Feed</Trans>,
            },
            {
                type: SocialProfileCategory.Replies,
                title: <Trans>Replies</Trans>,
            },
            {
                type: SocialProfileCategory.Likes,
                title: <Trans>Likes</Trans>,
            },
            {
                type: SocialProfileCategory.Media,
                title: <Trans>Media</Trans>,
            },
            {
                type: SocialProfileCategory.Collected,
                title: <Trans>Collected</Trans>,
            },
            {
                type: SocialProfileCategory.Channels,
                title: <Trans>Channels</Trans>,
            },
            {
                type: SocialProfileCategory.TruthSocial,
                title: <Trans>Truth Social</Trans>,
            },
        ].filter(({ type }) => {
            if (type === SocialProfileCategory.TruthSocial && (!status || id !== TRUMP_TWITTER_PROFILE.handle)) {
                return false;
            }

            return (isCurrentProfile ? LOGIN_SORTED_PROFILE_TAB_TYPE : SORTED_PROFILE_TAB_TYPE)[source].includes(type);
        });
    }, [id, source, tabTitles, isCurrentProfile, status, addressType, isWalletSource, showCollectionsTab]);

    const hasLimo = source === Source.Wallet && isSameEthereumAddress(resolvedId, VITALIK_ADDRESS);

    const handleTabClick = (cat: typeof category) => {
        const tabType = mapCategoryToTabType(cat, source);
        if (!tabType) return;

        // Use the non-simple version if Profile object is available
        if (refreshedSocialProfile && tabType) {
            captureProfileTabClick(refreshedSocialProfile, tabType);
            return;
        }

        // Fall back to simple version for wallet profiles or when Profile is not available
        if (source === Source.Wallet || source === Source.WalletMix) {
            if (cat === WalletProfileCategory.Activities) {
                captureProfileTabClickSimple(source, resolvedId, resolvedId, 'Feed');
            } else if (cat === WalletProfileCategory.Transactions) {
                TelemetryProvider.captureEventInSafe(EventId.PROFILE_WALLET_TRANSACTIONS_TAB_CLICK, {});
            } else if (cat === WalletProfileCategory.Prediction) {
                TelemetryProvider.captureEventInSafe(EventId.PROFILE_WALLET_PREDICTIONS_TAB_CLICK, {});
            } else if (cat === WalletProfileCategory.Cards) {
                TelemetryProvider.captureEventInSafe(EventId.PROFILE_WALLET_COLLECTIONS_TAB_CLICK, {});
            }
        } else {
            captureProfileTabClickSimple(source, id, id, tabType);
        }
    };

    return (
        <div className="sticky top-0 z-20 mt-[-60px] flex h-[110px] items-center border-b border-lightLineSecond bg-primaryBottom px-3 pt-[60px] dark:border-line">
            <UnderlineTabs size="md" sticky={false} className="min-w-0 flex-1 border-b-0 bg-transparent px-0">
                {categories.map(({ type, title }) => {
                    const profileUrl = getProfileUrl({ source, profileId: id, handle: id }, type, isCurrentProfile);

                    return type === SocialProfileCategory.TruthSocial ? (
                        <ToggleEnableButton
                            key={type}
                            replaceUrl={getProfileUrl(
                                { source, profileId: id, handle: id },
                                SocialProfileCategory.Feed,
                                isCurrentProfile,
                            )}
                            link={profileUrl}
                            inProfile
                            isActive={category === type}
                        />
                    ) : (
                        <UnderlineTab
                            key={type}
                            component={Link}
                            replace
                            active={category === type}
                            href={profileUrl}
                            onClick={() => handleTabClick(type)}
                        >
                            {title}
                        </UnderlineTab>
                    );
                })}
            </UnderlineTabs>
            {category === WalletProfileCategory.Activities ? (
                <ActivitiesFilter namespace={ActivitiesFilterNamespace.Profile} hasLimo={hasLimo} />
            ) : null}
            {category === WalletProfileCategory.Transactions && addressType === NetworkType.Ethereum ? (
                <TradesTypeFilter namespace={TradesFilterNamespace.Profile} networkType={addressType} />
            ) : null}
        </div>
    );
}
