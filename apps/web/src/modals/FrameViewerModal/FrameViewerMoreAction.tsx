import { CopyIcon } from '@dimensiondev/icons/CopyIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { ReloadIcon } from '@dimensiondev/icons/ReloadIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { MenuItem } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { useCopyText } from '#/hooks/useCopyText.js';
import type { FrameV2 } from '#/types/frame.js';

interface MoreActionProps {
    frame?: FrameV2;
    selectable?: boolean;
    disabled?: boolean;
    onReload?: () => void;
    onSwitchWallet?: () => void;
}

export const MoreAction = memo(function MoreAction({
    frame,
    selectable = true,
    disabled = false,
    onReload,
    onSwitchWallet,
}: MoreActionProps) {
    const [, handleCopy] = useCopyText(frame?.x_url ?? '', { enqueueSuccessMessage: true });

    return (
        <MoreActionMenu
            loginRequired={false}
            button={
                <Tooltip content={<Trans>More</Trans>} placement="top">
                    <MoreIcon width={24} height={24} className="text-main" />
                </Tooltip>
            }
        >
            <MenuGroup>
                {frame?.x_url ? (
                    <MenuItem>
                        {({ close }) => (
                            <MenuButton
                                className={selectable ? '' : 'select-none'}
                                disabled={disabled}
                                onClick={() => {
                                    close();
                                    handleCopy();
                                }}
                            >
                                <CopyIcon width={18} height={18} />
                                <span className="font-bold leading-[22px] text-main">
                                    <Trans>Copy frame URL</Trans>
                                </span>
                            </MenuButton>
                        )}
                    </MenuItem>
                ) : null}
                <MenuItem>
                    {({ close }) => (
                        <MenuButton
                            className={selectable ? '' : 'select-none'}
                            disabled={disabled}
                            onClick={() => {
                                close();
                                onReload?.();
                            }}
                        >
                            <ReloadIcon width={18} height={18} />
                            <span className="font-bold leading-[22px] text-main">
                                <Trans>Reload page</Trans>
                            </span>
                        </MenuButton>
                    )}
                </MenuItem>
                <MenuItem>
                    {({ close }) => (
                        <MenuButton
                            className={selectable ? '' : 'select-none'}
                            disabled={disabled}
                            onClick={() => {
                                close();
                                onSwitchWallet?.();
                            }}
                        >
                            <WalletIcon width={18} height={18} />
                            <span className="font-bold leading-[22px] text-main">
                                <Trans>Switch wallet</Trans>
                            </span>
                        </MenuButton>
                    )}
                </MenuItem>
            </MenuGroup>
        </MoreActionMenu>
    );
});
