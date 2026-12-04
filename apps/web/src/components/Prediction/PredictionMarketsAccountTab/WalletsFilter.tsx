'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { FilterPopover } from '#/components/FilterPopover.js';

export interface PolymarketWallet {
    wallet: string;
    proxy: string;
    isFireflyWallet: boolean;
    label: ReactNode;
}

interface WalletsFilterProps {
    wallets: PolymarketWallet[];
    currentWallet?: PolymarketWallet;
    onChange: (newWallet: PolymarketWallet) => void;
}

export const WalletsFilter = memo<WalletsFilterProps>(function WalletsFilter({ wallets, currentWallet, onChange }) {
    if (wallets.length < 2 || !currentWallet) return null;

    return (
        <FilterPopover
            className="mb-4"
            panelChrome={false}
            panelProps={{
                portal: false,
                anchor: 'top start',
                style: { height: 38 * wallets.length + 32 + 40 },
            }}
            buttonProps={{
                className:
                    'flex h-9 min-w-32 cursor-pointer items-center justify-between gap-1 rounded-md border border-secondaryLine bg-bottom px-2 text-sm font-semibold text-main focus:outline-none focus-visible:ring-2 focus-visible:ring-highlight',
            }}
            button={
                <>
                    <span>{currentWallet.label}</span>
                    <ChevronDownIcon className="size-4 text-secondary" />
                </>
            }
            panelClassName="no-scrollbar absolute bottom-full right-0 z-30 w-[380px] !max-w-[90vw] -translate-y-3 rounded-lg bg-lightBottom py-4 text-medium shadow-popover [--anchor-max-height:224px] dark:border dark:border-line dark:bg-darkBottom dark:shadow-none"
        >
            {({ close }) => (
                <>
                    <h1 className="h-7 px-4 text-lg font-bold text-main">
                        <Trans>Wallets</Trans>
                    </h1>
                    <div className="mt-2 space-y-1">
                        {wallets.map((wallet) => {
                            const isSelected = isSameEthereumAddress(wallet.proxy, currentWallet.proxy);

                            return (
                                <ClickableButton
                                    key={wallet.proxy}
                                    className={cn(
                                        'flex h-[34px] w-full items-center gap-3 truncate px-4 transition duration-150 ease-in hover:bg-lightBg',
                                        isSelected ? 'bg-lightBg font-semibold' : '',
                                    )}
                                    onClick={() => {
                                        onChange(wallet);
                                        close();
                                    }}
                                >
                                    <span className="min-w-0 flex-1 truncate text-left text-sm font-medium text-main">
                                        {wallet.label}
                                    </span>
                                </ClickableButton>
                            );
                        })}
                    </div>
                </>
            )}
        </FilterPopover>
    );
});
