import FireflyIcon from '@dimensiondev/assets/firefly-monochrome.svg';
import type { ProfilePageSource } from '@dimensiondev/enums';
import { NetworkType, Source } from '@dimensiondev/enums';
import { ExternalLinkIcon } from '@dimensiondev/icons/ExternalLinkIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import type { FireflyProfile, WalletProfile } from '@dimensiondev/types/firefly';
import { Loading } from '@dimensiondev/ui/Loading';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { getBlockExplorersURL } from '@dimensiondev/web3/utils/getBlockExplorersURL';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, useEffect, useMemo } from 'react';
import { mainnet } from 'viem/chains';

import {
    DialogOrDrawer,
    DialogOrDrawerContent,
    DialogOrDrawerHeader,
    DialogOrDrawerTitle,
} from '#/components/DialogOrDrawer.js';
import { Image } from '#/components/Image.js';
import type { RecipientItemProps } from '#/components/SendTransactionModal/RecipientItem.js';
import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { buildSelectWalletRows, type SelectWalletRow } from '#/helpers/send/buildSelectWalletRows.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { getAllPlatformProfileFromFirefly } from '#/providers/firefly/getAllPlatformProfileFromFirefly.js';

/**
 * "Select Wallet" sheet of the Send recipient page (Figma 2882:25697): the
 * wallets of a multi-address social match, ordered Primary > Firefly wallet >
 * ENS (FW-8185). Reads the ui-v2 tokens — mount inside a `.ui-v2` scope.
 */
export const SelectWalletSheet = memo(function SelectWalletSheet({
    recipient,
    networkType,
    open,
    onClose,
    onSelect,
}: {
    /** Social search result whose wallets are listed; null keeps the sheet closed. */
    recipient: RecipientItemProps | null;
    networkType: NetworkType;
    open: boolean;
    onClose: () => void;
    onSelect: (row: SelectWalletRow) => void;
}) {
    const source = recipient?.source as ProfilePageSource | undefined;
    const id = recipient?.id;

    useEffect(() => {
        if (open && recipient) {
            captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_SEND_RECIPIENT_CHANGE_WALLET_CLICK, {
                target_firefly_account_id: recipient.fireflyId ?? undefined,
                target_social_handle: recipient.handle ?? undefined,
            });
        }
    }, [open, recipient]);

    const { data, isLoading } = useQuery({
        queryKey: ['logged-in-firefly-profiles', source, id],
        enabled: open && !!source && !!id,
        queryFn: async () => {
            try {
                const relatedProfiles = await getAllPlatformProfileFromFirefly({ source: source!, id: id! }, false);
                return formatFireflyProfilesFromWalletProfiles(relatedProfiles) as FireflyProfile[];
            } catch {
                return null;
            }
        },
    });

    const rows = useMemo(() => {
        if (!data) return null;
        const walletProfiles = data
            .filter(
                (item) =>
                    item.identity.source === Source.Wallet &&
                    (item.__origin__ as WalletProfile).blockchain === networkType,
            )
            .map((item) => item.__origin__ as WalletProfile);
        return buildSelectWalletRows(walletProfiles);
    }, [data, networkType]);

    return (
        <DialogOrDrawer
            open={open}
            onOpenChange={(isOpen) => {
                if (!isOpen) onClose();
            }}
        >
            {/* The drawer portals to body, outside the route's `.ui-v2` token scope. */}
            <DialogOrDrawerContent className="ui-v2" bodyClassName="px-4 pb-6">
                <DialogOrDrawerHeader closeButton className="px-0 py-4 text-left">
                    <DialogOrDrawerTitle>
                        <Trans>Select Wallet</Trans>
                    </DialogOrDrawerTitle>
                </DialogOrDrawerHeader>
                {isLoading ? (
                    <Loading minHeight={230} />
                ) : !rows?.length ? (
                    <p className="py-8 text-center text-sm font-bold text-ui-v2-text-secondary">
                        <Trans>No wallet address found for this user.</Trans>
                    </p>
                ) : (
                    <div className="space-y-2">
                        {rows.map((row) => (
                            <SelectWalletRowButton
                                key={row.address}
                                row={row}
                                networkType={networkType}
                                onSelect={onSelect}
                            />
                        ))}
                    </div>
                )}
            </DialogOrDrawerContent>
        </DialogOrDrawer>
    );
});

function SelectWalletRowButton({
    row,
    networkType,
    onSelect,
}: {
    row: SelectWalletRow;
    networkType: NetworkType;
    onSelect: (row: SelectWalletRow) => void;
}) {
    // Tagged rows show the truncated form next to their badges (Figma 2882:25845).
    const hasTags = row.isPrimary || row.isFirefly;
    const explorerLink = networkExplorerLink(networkType, row.address);
    return (
        <div
            role="button"
            tabIndex={0}
            className="flex w-full cursor-pointer items-center gap-2.5 py-3 text-left"
            onClick={() => onSelect(row)}
        >
            <span className="relative size-10 shrink-0">
                {row.ens && row.avatar ? (
                    <>
                        <Image src={row.avatar} alt={row.ens} width={40} height={40} className="size-10 rounded-full" />
                        {row.isFirefly ? (
                            <span className="absolute -bottom-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-ui-v2-surface-neutral text-ui-v2-text-inverse">
                                <FireflyIcon width={10} height={10} />
                            </span>
                        ) : null}
                    </>
                ) : (
                    <span className="flex size-10 items-center justify-center rounded-full bg-ui-v2-action-primary text-white">
                        <WalletIcon variant="filled" width={24} height={24} />
                    </span>
                )}
            </span>
            <span className="flex min-w-0 flex-1 items-center gap-1">
                {row.ens ? (
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold leading-[22px] text-ui-v2-text-primary">
                            {row.ens}
                        </span>
                        <span className="block truncate font-mono text-xs font-medium leading-4 text-ui-v2-text-tertiary">
                            {formatAddress(row.address, 4)}
                        </span>
                    </span>
                ) : (
                    <span
                        className={classNames(
                            'min-w-0 flex-1 font-mono text-sm font-medium leading-5 text-ui-v2-text-primary',
                            hasTags ? 'truncate' : 'break-all',
                        )}
                    >
                        {hasTags ? formatAddress(row.address, 4) : row.address}
                    </span>
                )}
                {row.isPrimary ? (
                    <span className="flex h-5 shrink-0 items-center rounded-full bg-ui-v2-action-primary/[0.16] px-2 text-xs font-medium leading-4 text-ui-v2-action-primary">
                        <Trans>Primary</Trans>
                    </span>
                ) : null}
                {row.isFirefly && !row.ens ? (
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-ui-v2-action-primary/[0.16] text-ui-v2-action-primary">
                        <FireflyIcon width={12} height={12} />
                    </span>
                ) : null}
            </span>
            {explorerLink ? (
                <a
                    href={explorerLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-ui-v2-text-primary"
                    onClick={(event) => event.stopPropagation()}
                >
                    <ExternalLinkIcon width={16} height={16} aria-hidden />
                </a>
            ) : null}
        </div>
    );
}

/** Explorer link is only wired for EVM addresses; Solana rows omit it. */
function networkExplorerLink(networkType: NetworkType, address: string) {
    return networkType === NetworkType.Ethereum ? getBlockExplorersURL(mainnet.id, address, 'address') : null;
}
