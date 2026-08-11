'use client';

import DoubleUser from '@dimensiondev/assets/double-user.svg';
import ProfileIcon from '@dimensiondev/assets/profile.svg';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { ProfileSourceIcon } from '#/components/ProfileSourceIcon.js';
import { useAsyncStatusAll } from '#/hooks/useAsyncStatus.js';
import { useCurrentProfiles } from '#/hooks/useCurrentProfile.js';

interface Props {
    iconOnly?: boolean;
    onClick: () => void;
}

export const AccountConnectButton = memo<Props>(function AccountConnectButton({ iconOnly = false, onClick }) {
    const profiles = useCurrentProfiles();
    const isLoading = useAsyncStatusAll();

    const button = (
        <ClickableButton
            disabled={isLoading}
            onClick={onClick}
            className={classNames(
                'flex items-center text-main',
                iconOnly
                    ? 'size-10 justify-center rounded-xl border border-line bg-lightBg shadow-sm hover:bg-bg focus-visible:bg-bg'
                    : 'h-10 min-w-[120px] gap-3 whitespace-nowrap rounded-lg bg-lightBg px-4 text-lg leading-6',
            )}
            aria-label={iconOnly ? 'My Accounts' : undefined}
        >
            {iconOnly ? (
                isLoading ? (
                    <LoadingIcon size={20} />
                ) : (
                    <span className="relative flex size-5 items-center justify-center">
                        <ProfileIcon width={20} height={20} />
                        {profiles.length ? (
                            <span
                                aria-hidden
                                className="absolute -bottom-0.5 -right-0.5 size-2 rounded-full border border-lightBg bg-highlight"
                            />
                        ) : null}
                    </span>
                )
            ) : !profiles.length ? (
                <>
                    {isLoading ? <LoadingIcon size={20} /> : <DoubleUser />}
                    <Trans>My Accounts</Trans>
                </>
            ) : (
                <>
                    <Trans>My Accounts</Trans>
                    {isLoading ? (
                        <LoadingIcon size={20} />
                    ) : (
                        <div className="flex items-center">
                            {profiles.map((profile, index, self) => {
                                return (
                                    <ProfileSourceIcon
                                        key={index}
                                        source={profile.source}
                                        className={index > 0 && self.length > 1 ? '-ml-2' : undefined}
                                        style={{ zIndex: self.length - index }}
                                    />
                                );
                            })}
                        </div>
                    )}
                </>
            )}
        </ClickableButton>
    );

    return iconOnly ? (
        <Tooltip content={<Trans>My Accounts</Trans>} placement="right">
            {button}
        </Tooltip>
    ) : (
        button
    );
});
