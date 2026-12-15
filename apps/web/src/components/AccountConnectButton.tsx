'use client';

import { UserIcon } from '@dimensiondev/icons/UserIcon';
import { UsersIcon } from '@dimensiondev/icons/UsersIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { ProfileSourceIcon } from '#/components/ProfileSourceIcon.js';
import { useAsyncStatusAll } from '#/hooks/useAsyncStatus.js';
import { useCurrentProfiles } from '#/hooks/useCurrentProfile.js';

interface Props {
    iconOnly?: boolean;
    /** Full-width sticky CTA for the mobile drawer footer. */
    fullWidth?: boolean;
    onClick: () => void;
}

/**
 * One button in both sidebar modes, so the sidebar can animate between them: the label and the
 * connected sources sit in a collapsible track that closes in the icon-only mode while the
 * profile glyph fades in on the left, and the box shrinks around it (SidebarMode.css).
 */
export const AccountConnectButton = memo<Props>(function AccountConnectButton({
    iconOnly = false,
    fullWidth = false,
    onClick,
}) {
    const profiles = useCurrentProfiles();
    const isLoading = useAsyncStatusAll();
    const hasProfiles = profiles.length > 0;

    return (
        <Tooltip content={<Trans>My Accounts</Trans>} placement="right" disabled={!iconOnly}>
            <ClickableButton
                disabled={isLoading}
                onClick={onClick}
                data-sidebar-mode={iconOnly ? 'compact' : 'expanded'}
                className={cn(
                    'flex items-center whitespace-nowrap border bg-lightBg text-main transition-[min-width,padding,border-radius,border-color,box-shadow,gap] duration-300 ease-in-out motion-reduce:transition-none',
                    fullWidth
                        ? 'min-h-12 w-full justify-center gap-3 rounded-full border-transparent px-4 text-xl font-bold leading-7'
                        : 'h-10 text-lg leading-6',
                    fullWidth
                        ? null
                        : iconOnly
                          ? 'min-w-10 gap-0 rounded-xl border-line px-[9px] shadow-sm hover:bg-bg focus-visible:bg-bg'
                          : 'min-w-[120px] max-w-full gap-3 rounded-lg border-transparent px-3 lg:px-4',
                )}
                aria-label={iconOnly ? 'My Accounts' : undefined}
            >
                {/* With connected sources the expanded label leads, so the glyph slot is compact-only. */}
                <span
                    className={cn('relative flex size-5 shrink-0 items-center justify-center', {
                        'sidebar-compact-only': hasProfiles,
                    })}
                >
                    {isLoading ? (
                        <LoadingIcon size="md" />
                    ) : (
                        <>
                            <UserIcon className="sidebar-compact-only absolute inset-0" width={20} height={20} />
                            {hasProfiles ? (
                                <span
                                    aria-hidden
                                    className="sidebar-compact-only absolute -bottom-0.5 -right-0.5 size-2 rounded-full border border-lightBg bg-highlight"
                                />
                            ) : (
                                <UsersIcon className="sidebar-expanded-only absolute inset-0 size-5" />
                            )}
                        </>
                    )}
                </span>
                <span className="sidebar-collapsible min-w-0">
                    <span className="sidebar-expanded-only flex min-w-0 items-center gap-2 lg:gap-3">
                        <span className="truncate">
                            <Trans>My Accounts</Trans>
                        </span>
                        {hasProfiles ? (
                            isLoading ? (
                                <LoadingIcon size="md" />
                            ) : (
                                <span className="flex shrink-0 items-center">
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
                                </span>
                            )
                        ) : null}
                    </span>
                </span>
            </ClickableButton>
        </Tooltip>
    );
});
