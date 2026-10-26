'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { FlagIcon } from '@dimensiondev/icons/FlagIcon';
import type { ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { Trans } from '@lingui/react/macro';

import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { enqueueErrorMessage, enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface Props extends Omit<ClickableButtonProps, 'children'> {
    profile: Profile;
    onConfirm?(): void;
}

export function ReportProfileButton({ profile, ref, onConfirm, onClick, ...rest }: Props) {
    const [{ loading }, handleReport] = useAsyncFn(async () => {
        try {
            const provider = resolveSocialMediaProvider(profile.source);
            const result = await provider.reportProfile(profile.profileId);
            if (result) enqueueSuccessMessage(<Trans>Report submitted on {profile.source}</Trans>);
            else enqueueErrorMessage(<Trans>Failed to report @{getProfileDisplayHandle(profile)}</Trans>);
            return result;
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to report @{getProfileDisplayHandle(profile)}.</Trans>);
            throw error;
        }
    }, [profile]);

    return (
        <MenuButton
            {...rest}
            disabled={loading}
            onClick={async (event) => {
                onClick?.(event);
                const confirmed = await openAndWaitForCloseConfirmModal({
                    title: <Trans>Report @{getProfileDisplayHandle(profile)}</Trans>,
                    content: (
                        <div className="text-main">
                            <Trans>Are you sure you want to report this user?</Trans>
                        </div>
                    ),
                    variant: 'normal',
                });
                if (!confirmed) return;
                onConfirm?.();
                await handleReport();
            }}
            ref={ref}
        >
            {loading ? <LoadingIcon size="md" /> : <FlagIcon width={18} height={18} />}
            <span className="font-bold leading-[22px] text-main">
                <Trans>Report @{getProfileDisplayHandle(profile)}</Trans>
            </span>
        </MenuButton>
    );
}
