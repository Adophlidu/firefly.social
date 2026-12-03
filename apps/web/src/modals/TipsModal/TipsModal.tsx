import { TIPS_SUPPORT_NETWORKS } from '@dimensiondev/constants/computed';
import { NetworkType, Source } from '@dimensiondev/enums';
import type { FireflyProfile, Profile, WalletProfile } from '@dimensiondev/types/firefly';
import { getEnsNameFromWalletProfile } from '@dimensiondev/web3/resolvers/getEnsNameFromWalletProfile';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { Trans } from '@lingui/react/macro';
import { type Ref, useCallback, useEffect, useMemo, useState } from 'react';

import { TipsModelRouter } from '#/components/Tips/TipsModalRouter.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { resolveInitialTipsRoute, tipsPathForStep } from '#/helpers/tipsFlow.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { TipsModalRefType, TipsSuccessResult } from '#/modals/TipsModal/refs.js';
import type { FireflyTipsProfile } from '#/providers/types/Firefly.js';
import { normalizeTipUsdtPreset, useTipsPreferenceStore } from '#/store/useTipsPreferenceStore.js';
import { useTipsStore } from '#/store/useTipsStore.js';

function formatTipsProfiles(profiles: FireflyProfile[]) {
    const socialProfiles = profiles
        .filter(({ identity }) => identity.source !== Source.Wallet)
        .map(
            (p) =>
                ({
                    platform: p.identity.source.toLowerCase(),
                    handle: p.displayName,
                }) as unknown as Profile,
        );
    const walletProfiles = profiles
        .filter((profile) => {
            const origin = profile.__origin__ as WalletProfile;
            return profile.identity.source === Source.Wallet && TIPS_SUPPORT_NETWORKS.includes(origin.blockchain);
        })
        .map((profile) => {
            const { address, blockchain, avatar } = profile.__origin__ as WalletProfile;
            const ens = getEnsNameFromWalletProfile(profile.__origin__ as WalletProfile);
            return {
                ...profile,
                displayName: ens || formatAddressEthereum(address, 8),
                address,
                avatar,
                ens,
                networkType: blockchain,
            };
        });
    return { walletProfiles, socialProfiles };
}

function formatWalletHandle(profiles: FireflyTipsProfile[], address: string) {
    const profile = profiles.find((profile) => isSameEthereumAddress(profile.address, address))
        ?.__origin__ as WalletProfile;
    return profile?.primary_ens ?? formatAddressEthereum(address, 4);
}

function getSortPriority(walletProfile: WalletProfile, handle: string | null) {
    const { blockchain, isDefault, primary_ens } = walletProfile;
    if (isDefault && blockchain === NetworkType.Ethereum) return 5;
    if (isDefault && blockchain === NetworkType.Solana) return 4;
    if (primary_ens && primary_ens === handle) return 3;
    if (primary_ens) return 2;
    return 1;
}

interface Props {
    ref: Ref<TipsModalRefType>;
}

export function TipsModal({ ref }: Props) {
    const { reset, update, open, recipientList } = useTipsStore();
    const hasHydrated = useTipsPreferenceStore((state) => state.hasHydrated);
    // Held in render state (not a ref) so the success handler is passed down on the same render that opens the modal.
    const [successOptions, setSuccessOptions] = useState<{
        onSuccess?: (result: TipsSuccessResult) => Promise<void> | void;
        closeOnSuccess: boolean;
    }>({ closeOnSuccess: false });

    const [, dispatch] = useSingletonModal(ref, {
        name: 'tips-modal',
        onOpen: ({ identity, handle, profiles, post, pureWallet = false, closeOnSuccess = false, onSuccess }) => {
            // avoid UI flicker when closing
            reset();
            setSuccessOptions({ onSuccess, closeOnSuccess });

            try {
                const { walletProfiles, socialProfiles } = formatTipsProfiles(profiles);

                walletProfiles.sort(
                    (a, b) =>
                        getSortPriority(b.__origin__ as WalletProfile, handle) -
                        getSortPriority(a.__origin__ as WalletProfile, handle),
                );
                update({
                    recipientList: walletProfiles,
                    recipient: walletProfiles[0] || null,
                    identity,
                    post: post ?? null,
                    handle:
                        identity.source === Source.Wallet && !handle
                            ? formatWalletHandle(walletProfiles, identity.id)
                            : handle,
                    pureWallet,
                    socialProfiles,
                    selectedUsdtValue: normalizeTipUsdtPreset(useTipsPreferenceStore.getState().selectedUsdtValue),
                });
            } catch (error) {
                enqueueMessageFromError(error, <Trans>Failed to send tip. Please try again later.</Trans>);
                throw error;
            } finally {
                update({ open: true });
            }
        },
        onClose: () => {
            update({ open: false });
            setSuccessOptions({ closeOnSuccess: false });
        },
    });

    const onClose = useCallback(() => {
        dispatch?.close();
    }, [dispatch]);

    // The saved preset may hydrate after the modal opened. Apply it once, never over an amount the user typed.
    useEffect(() => {
        if (!open || !hasHydrated || useTipsStore.getState().amount) return;
        update({ selectedUsdtValue: normalizeTipUsdtPreset(useTipsPreferenceStore.getState().selectedUsdtValue) });
    }, [open, hasHydrated, update]);

    const initialEntries = useMemo(
        () => [tipsPathForStep(resolveInitialTipsRoute(recipientList.length))],
        [recipientList],
    );

    return (
        <TipsModelRouter
            onClose={onClose}
            onSuccess={successOptions.onSuccess}
            closeOnSuccess={successOptions.closeOnSuccess}
            open={open}
            initialEntries={initialEntries}
        />
    );
}
