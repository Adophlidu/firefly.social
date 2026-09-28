import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import {
    DialogOrDrawer,
    DialogOrDrawerContent,
    DialogOrDrawerHeader,
    DialogOrDrawerTitle,
} from '#/components/DialogOrDrawer.js';
import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { AccountIcon } from '#/components/FireflyWallet/AccountIcon.js';
import { iconPlayingHandlers } from '#/helpers/iconPlayingHandlers.js';

export interface AccountPickerOption {
    account: PortfolioAccount;
    label: ReactNode;
}

function accountSubtitle(account: PortfolioAccount): ReactNode {
    switch (account) {
        case 'tokens':
            return <Trans>Trading crypto and stock assets</Trans>;
        case 'predictions':
            return <Trans>Predicting markets on Polymarket</Trans>;
        case 'perps':
            return <Trans>Trading perpetuals on Hyperliquid</Trans>;
    }
}

/** Bottom sheet listing the sub-accounts for the Deposit/Send quick actions (Figma 2960:4500). */
export const AccountPickerSheet = memo(function AccountPickerSheet({
    open,
    onClose,
    title,
    options,
    onSelect,
}: {
    open: boolean;
    onClose: () => void;
    title: ReactNode;
    options: AccountPickerOption[];
    onSelect: (account: PortfolioAccount) => void;
}) {
    // Drives the one-shot hover motion of the row's AccountIcon (see AccountIcon.css).
    const iconPlaying = iconPlayingHandlers<HTMLButtonElement>('account-icon');
    return (
        <DialogOrDrawer
            open={open}
            onOpenChange={(isOpen) => {
                if (!isOpen) onClose();
            }}
        >
            <DialogOrDrawerContent bodyClassName="px-4 pb-6">
                <DialogOrDrawerHeader closeButton className="px-0 py-4 text-left">
                    <DialogOrDrawerTitle>{title}</DialogOrDrawerTitle>
                </DialogOrDrawerHeader>
                <div className="space-y-2">
                    {options.map((option) => (
                        <button
                            key={option.account}
                            type="button"
                            className="flex w-full cursor-pointer items-center gap-3 rounded-xl py-2 text-left duration-100 hover:bg-bg active:scale-[0.99]"
                            onClick={() => {
                                onSelect(option.account);
                                onClose();
                            }}
                            {...iconPlaying}
                        >
                            <AccountIcon account={option.account} />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-[15px] font-semibold leading-[22px] text-main">
                                    {option.label}
                                </span>
                                <span className="block truncate text-[13px] leading-[16px] text-second">
                                    {accountSubtitle(option.account)}
                                </span>
                            </span>
                        </button>
                    ))}
                </div>
            </DialogOrDrawerContent>
        </DialogOrDrawer>
    );
});
