'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { UnlinkIcon } from '@dimensiondev/icons/UnlinkIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { ProfileName } from '@dimensiondev/ui/ProfileName';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { memo, useMemo } from 'react';

import { ConnectionListGroup } from '#/app/[locale]/(settings)/components/ConnectionListGroup.js';
import { ConnectionListToolbar } from '#/app/[locale]/(settings)/components/ConnectionListToolbar.js';
import { FarcasterAccountActions } from '#/app/[locale]/(settings)/components/FarcasterAccountActions.js';
import { useConnectionListFilters } from '#/app/[locale]/(settings)/components/hooks/useConnectionListFilters.js';
import { LensAccountActions } from '#/app/[locale]/(settings)/components/LensAccountActions.js';
import { PrimaryButton } from '#/app/[locale]/(settings)/components/PrimaryButton.js';
import { ErrorHandler } from '#/components/ErrorHandler.js';
import { ProfileAvatar } from '#/components/ProfileAvatar.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { openAndWaitForCloseDisconnectFireflyAccountModal } from '#/controllers/openDisconnectFireflyAccountModal.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { getSessionsFromStorageBySource } from '#/helpers/getSessionFromStorage.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { resolveConnectionPlatform } from '#/helpers/resolveConnectionPlatform.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useAllConnectionsFormattedWithProfiles } from '#/hooks/useAllConnectionsFormattedWithProfiles.js';
import { useProfileStoreAll } from '#/hooks/useProfileStore.js';
import { checkBatchCustodyWallet } from '#/providers/firefly/endpoint/checkBatchCustodyWallet.js';
import type { Account } from '#/providers/types/Account.js';

type SocialConnectionGroup = NonNullable<
    ReturnType<typeof useAllConnectionsFormattedWithProfiles>['data']
>['socialConnections'][number];
type SocialConnectionItem = SocialConnectionGroup['items'][number];

function isConnectedItem({ connection }: SocialConnectionItem) {
    return !!(
        ('connectedAt' in connection && connection.connectedAt) ||
        ('connected' in connection && connection.connected)
    );
}

function matchesQuery({ profile }: SocialConnectionItem, query: string) {
    return [profile.displayName, profile.handle].some((x) => x?.toLowerCase().includes(query));
}

function DisconnectButton({ account }: { account: Pick<Account, 'profile' | 'origin'> }) {
    const all = useProfileStoreAll();
    const { data } = useAllConnectionsFormattedWithProfiles();
    const [{ loading }, disconnect] = useAsyncFn(async () => {
        const localAccounts = Object.keys(all)
            .map((k) => {
                const key = k as SocialSource;
                return all[key]?.accounts;
            })
            .filter((x) => x)
            .flat();
        const accounts = data?.socialConnections.flatMap((x) => x.items.filter(isConnectedItem)) ?? [];
        if (
            accounts.length <= 1 ||
            (localAccounts.length <= 1 && localAccounts.some((a) => isSameProfile(a.profile, account.profile)))
        ) {
            enqueueErrorMessage(
                t`Failed to disconnect. Please leave at least 1 account or wallet address connected to keep your immersive experience in Firefly.`,
            );
            return;
        }
        await openAndWaitForCloseDisconnectFireflyAccountModal({
            account,
        });
    }, [account, all, data]);

    return <IconButton icon={UnlinkIcon} label={t`Disconnect`} loading={loading} onClick={disconnect} />;
}

interface AccountRowProps {
    source: SocialSource;
    item: SocialConnectionItem;
    isCustodyWallet: boolean;
}

const AccountRow = memo(function AccountRow({ source, item, isCustodyWallet }: AccountRowProps) {
    const { connection, profile, account } = item;
    const isConnected = isConnectedItem(item);

    // The backend refuses to unlink connections it created itself (a Lens account
    // from `lens-account`, a Farcaster account registered through Firefly), so
    // those rows show no Disconnect button, like Firefly wallets.
    const isDisconnectRestricted = connection.canDisconnect === false;
    // A Firefly-created Lens account cannot be set as primary either.
    const isPrimaryRestricted = source === Source.Lens && isDisconnectRestricted;

    return (
        <motion.li layoutId={profile.profileId} className="flex h-[60px] w-full items-center gap-3 px-3">
            {isConnected ? (
                <PrimaryButton
                    platformId={connection.id}
                    platform={resolveConnectionPlatform(source)}
                    isDefault={connection.isDefault}
                    profile={profile}
                    disabled={isPrimaryRestricted}
                    tooltipContent={
                        connection.isDefault ? <Trans>Primary account</Trans> : <Trans>Set as primary account</Trans>
                    }
                />
            ) : (
                <Tooltip
                    placement="top"
                    content={
                        <Trans>
                            It is related account retrieved from connected wallets. Please sign in to set as primary
                            account.
                        </Trans>
                    }
                >
                    <AlertCircleIcon width={20} height={20} className="size-5 shrink-0 text-second" />
                </Tooltip>
            )}
            <ProfileAvatar profile={profile} size={36} enableDefaultAvatar={profile.source === Source.Lens} />
            <ProfileName profile={profile} />
            <div className="ml-auto flex items-center gap-2">
                {isConnected ? (
                    <>
                        {source === Source.Farcaster &&
                        getSessionsFromStorageBySource(Source.Farcaster).some(
                            (x) => x.profileId === profile.profileId,
                        ) ? (
                            <FarcasterAccountActions profile={profile} isCustodyWallet={isCustodyWallet} />
                        ) : null}
                        {source === Source.Lens ? <LensAccountActions profile={profile} /> : null}
                        {isDisconnectRestricted ? null : (
                            <DisconnectButton account={{ profile, origin: account?.origin }} />
                        )}
                    </>
                ) : null}
            </div>
        </motion.li>
    );
});

export function AccountCards() {
    const { data, isLoading, error, refetch } = useAllConnectionsFormattedWithProfiles();

    const groups = useMemo(() => {
        if (!data) return [];
        return data.socialConnections
            .filter(({ items }) => items.length)
            .map(({ source, items }) => ({
                key: source,
                // Primary first (already sorted upstream), then connected, then related accounts.
                items: [...items].sort((a, b) => Number(isConnectedItem(b)) - Number(isConnectedItem(a))),
            }));
    }, [data]);

    const farcasterFids = useMemo(() => {
        return groups
            .filter(({ key }) => key === Source.Farcaster)
            .flatMap(({ items }) => items.filter(isConnectedItem).map(({ profile }) => profile.profileId));
    }, [groups]);

    const { data: custodyWalletData, isLoading: isCustodyWalletLoading } = useQuery({
        queryKey: ['checkBatchCustodyWallet', farcasterFids.sort()],
        queryFn: async () => {
            if (farcasterFids.length === 0) return {};
            return checkBatchCustodyWallet(farcasterFids);
        },
        enabled: farcasterFids.length > 0,
    });

    const { query, setQuery, activeFilter, setFilter, totalCount, showFilters, searching, visibleGroups } =
        useConnectionListFilters(groups, matchesQuery);

    if (isLoading || isCustodyWalletLoading) {
        return <Loading />;
    }

    if (!data) {
        if (error) {
            return <ErrorHandler reset={refetch} error={error} />;
        }
        return null;
    }

    return (
        <div className="flex w-full flex-col gap-6">
            <ConnectionListToolbar
                showFilters={showFilters}
                searchLabel={t`Search connected accounts`}
                query={query}
                onQueryChange={setQuery}
                action={
                    <ActionButton size="sm" onClick={() => openLoginModalWithGuard()}>
                        <Trans>Add account</Trans>
                    </ActionButton>
                }
                filterLabel={t`Filter by platform`}
                filterOptions={groups.map(({ key, items }) => ({
                    key,
                    icon: <SocialSourceIcon source={key} size={16} />,
                    label: resolveSourceName(key),
                    count: items.length,
                }))}
                activeFilter={activeFilter}
                onFilterChange={setFilter}
                totalCount={totalCount}
            />

            {visibleGroups.length ? (
                visibleGroups.map(({ key, items, total }) => (
                    <ConnectionListGroup
                        key={key}
                        id={`connected-accounts-${key}`}
                        icon={<SocialSourceIcon source={key} size={20} />}
                        title={resolveSourceName(key)}
                        items={items}
                        total={total}
                        searching={searching}
                        renderItem={(item) => (
                            <AccountRow
                                key={item.profile.profileId}
                                source={key}
                                item={item}
                                isCustodyWallet={custodyWalletData?.[item.profile.profileId] === true}
                            />
                        )}
                    />
                ))
            ) : searching ? (
                <NoResultsFallback size="sm" role="status" message={<Trans>No accounts match “{query}”</Trans>} />
            ) : null}
        </div>
    );
}
