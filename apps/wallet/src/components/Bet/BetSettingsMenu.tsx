import { KeyIcon } from '@dimensiondev/icons/KeyIcon';
import { SettingsIcon } from '@dimensiondev/icons/SettingsIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MenuListItem } from '@dimensiondev/ui/MenuListItem';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { MenuItem } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useState } from 'react';

import { AutoRedeemDialog } from '#/components/Bet/AutoRedeemDialog.js';
import type { PolymarketAutoRedeemAction } from '#/providers/types/Firefly.js';

interface BetSettingsMenuProps {
    showExportKey: boolean;
    /** Absent = backend has not shipped auto-redeem yet; the row stays hidden. */
    autoRedeemEnabled: boolean | undefined;
    onExportKey: () => void;
}

/** Settings dropdown on the Predictions nav bar: Show Polymarket private key + Polymarket auto redeem. */
export function BetSettingsMenu({ showExportKey, autoRedeemEnabled, onExportKey }: BetSettingsMenuProps) {
    // Latched when the row is clicked: a successful toggle flips autoRedeemEnabled while the
    // dialog is still open, and that must not turn the open confirmation into its opposite.
    const [autoRedeemAction, setAutoRedeemAction] = useState<PolymarketAutoRedeemAction>('enable');
    const [autoRedeemOpen, setAutoRedeemOpen] = useState(false);
    const showAutoRedeem = typeof autoRedeemEnabled === 'boolean';

    return (
        <>
            <MoreActionMenu
                button={<SettingsIcon className="size-6 text-main" />}
                tooltip={t`Settings`}
                buttonProps={{
                    'aria-label': t`Settings`,
                    className:
                        'hover:bg-lightBg active:bg-lightBg inline-flex size-9 items-center justify-center rounded-lg transition-colors',
                }}
            >
                <MenuGroup dense>
                    {showExportKey ? (
                        <MenuItem>
                            {({ close }) => (
                                <MenuListItem
                                    icon={<KeyIcon className="size-6 shrink-0" />}
                                    title={<Trans>Show Polymarket private key</Trans>}
                                    onClick={() => {
                                        close();
                                        onExportKey();
                                    }}
                                />
                            )}
                        </MenuItem>
                    ) : null}
                    {showAutoRedeem ? (
                        <MenuItem>
                            {({ close }) => (
                                <MenuListItem
                                    icon={<WalletIcon className="size-6 shrink-0" />}
                                    title={<Trans>Polymarket auto redeem</Trans>}
                                    onClick={() => {
                                        close();
                                        setAutoRedeemAction(autoRedeemEnabled === true ? 'disable' : 'enable');
                                        setAutoRedeemOpen(true);
                                    }}
                                />
                            )}
                        </MenuItem>
                    ) : null}
                </MenuGroup>
            </MoreActionMenu>
            {showAutoRedeem ? (
                <AutoRedeemDialog action={autoRedeemAction} open={autoRedeemOpen} onOpenChange={setAutoRedeemOpen} />
            ) : null}
        </>
    );
}
