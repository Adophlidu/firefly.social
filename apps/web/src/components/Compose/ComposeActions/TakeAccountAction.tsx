'use client';

import { Source } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { BottomSheet } from '@dimensiondev/ui/BottomSheet';
import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useRef, useState } from 'react';

import type { ComposeActionTriggerProps } from '#/components/Compose/ComposeActions/types.js';
import { SessionExpiredError } from '#/constants/error.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { useAccounts } from '#/hooks/useAccounts.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import type { Account } from '#/providers/types/Account.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { switchAccount } from '#/services/account.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import { TAKE_ACCOUNT_FIREFLY_LENS, useTakeAccountStore } from '#/store/useTakeAccountStore.js';

/** The profile a Take publishes as: the Firefly Lens account, or the user's current Lens account. */
function useTakeProfile(): Profile | null {
    const { useFireflyLensAccount } = useCompositePost();
    const fireflyLensProfile = useFireflyLensProfileStore.use.currentProfile();
    const lensProfile = useCurrentProfile(Source.Lens);
    return useFireflyLensAccount ? fireflyLensProfile : lensProfile;
}

/** Whether a Take can switch accounts: more than one of the Firefly Lens account and the user's own Lens accounts. */
export function useCanSwitchTakeAccount() {
    const hasFireflyLens = !!useFireflyLensProfileStore.use.currentProfile();
    return useAccounts(Source.Lens).length + (hasFireflyLens ? 1 : 0) > 1;
}

/** The accounts a Take can publish from: the Firefly Lens account and the user's own Lens accounts. */
export const TakeAccountPanel = memo(function TakeAccountPanel({ onSelected }: { onSelected: () => void }) {
    const { useFireflyLensAccount } = useCompositePost();
    const updateUseFireflyLensAccount = useComposeStateStore.use.updateUseFireflyLensAccount();
    const fireflyLensProfile = useFireflyLensProfileStore.use.currentProfile();
    const lensAccounts = useAccounts(Source.Lens);
    const currentLensProfile = useCurrentProfile(Source.Lens);
    const uid = useFireflyProfileStore.use.currentProfile()?.profileId;
    const setTakeAccount = useTakeAccountStore.use.setTakeAccount();
    const [pendingKey, setPendingKey] = useState<string | null>(null);

    const select = async (key: string, account: Account | null) => {
        if (pendingKey) return;
        setPendingKey(key);
        try {
            // Publishing from an own Lens account needs it to be the current one (a site-wide switch).
            if (account && currentLensProfile?.profileId !== account.profile.profileId) await switchAccount(account);
            updateUseFireflyLensAccount(!account);
            if (uid) setTakeAccount(uid, key);
            onSelected();
        } catch (error) {
            if (!(error instanceof SessionExpiredError)) {
                enqueueMessageFromError(error, <Trans>Failed to switch account.</Trans>);
            }
        } finally {
            setPendingKey(null);
        }
    };

    const rows: Array<{ key: string; profile: Profile | null; account: Account | null; selected: boolean }> = [
        {
            key: TAKE_ACCOUNT_FIREFLY_LENS,
            profile: fireflyLensProfile,
            account: null,
            selected: !!useFireflyLensAccount,
        },
        ...lensAccounts.map((account) => ({
            key: account.profile.profileId,
            profile: account.profile,
            account,
            selected: !useFireflyLensAccount && currentLensProfile?.profileId === account.profile.profileId,
        })),
    ];

    return (
        <div className="no-scrollbar flex max-h-[168px] flex-col overflow-y-auto rounded-lg bg-lightBottom text-medium dark:bg-darkBottom md:max-h-[216px]">
            {rows.map(({ key, profile, account, selected }) =>
                profile ? (
                    <ClickableButton
                        key={key}
                        className="flex h-12 shrink-0 items-center justify-between px-3 hover:bg-bg"
                        disabled={!!pendingKey}
                        onClick={() => select(key, account)}
                    >
                        <span className="flex min-w-0 items-center gap-2">
                            <Avatar src={profile.pfp} size={24} alt={profile.handle} />
                            <span className={cn('truncate', selected ? 'text-main' : 'text-secondary')}>
                                @{getProfileDisplayHandle(profile)}
                            </span>
                        </span>
                        {pendingKey === key ? <LoadingIcon /> : <CircleCheckboxIcon size={18} checked={selected} />}
                    </ClickableButton>
                ) : null,
            )}
        </div>
    );
});

/** The "Post as" pill of a Take: picks the Lens account the Take publishes from. */
export const TakeAccountAction = memo(function TakeAccountAction({ expanded, onToggle }: ComposeActionTriggerProps) {
    const profile = useTakeProfile();
    const pillRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const isMedium = useIsMedium();

    const content = (isExpanded: boolean) => (
        <>
            <span className="text-nowrap text-[14px] leading-[18px] text-highlight">
                <Trans>Post as</Trans>
            </span>
            {profile ? (
                <span className="flex min-w-0 items-center gap-1 font-bold">
                    <Avatar src={profile.pfp} size={16} alt={profile.handle} />
                    <span className="max-w-[160px] truncate">@{getProfileDisplayHandle(profile)}</span>
                </span>
            ) : null}
            <ChevronDownIcon
                className={cn('size-4 text-highlight transition-transform', isExpanded ? '' : '-rotate-90')}
                aria-hidden="true"
            />
        </>
    );

    if (isMedium)
        return (
            <div ref={pillRef} className="flex items-center gap-x-1 font-bold">
                <button
                    type="button"
                    className="flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-highlight transition-colors hover:bg-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-highlight aria-expanded:bg-bg"
                    aria-haspopup="dialog"
                    aria-expanded={expanded}
                    onClick={() => {
                        if (pillRef.current) onToggle(pillRef.current);
                    }}
                >
                    {content(expanded)}
                </button>
            </div>
        );

    return (
        <div className="flex items-center gap-x-1 font-bold">
            <ClickableButton
                className="flex items-center gap-1 rounded-full px-2 py-1 text-highlight transition-colors hover:bg-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-highlight aria-expanded:bg-bg"
                onClick={() => setOpen(true)}
                aria-expanded={open}
            >
                {content(open)}
            </ClickableButton>
            <BottomSheet open={open} onClose={() => setOpen(false)}>
                <TakeAccountPanel onSelected={() => setOpen(false)} />
            </BottomSheet>
        </div>
    );
});
