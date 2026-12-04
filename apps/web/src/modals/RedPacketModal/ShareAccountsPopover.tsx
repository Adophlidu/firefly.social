import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { cn } from '@dimensiondev/utils/cn';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import { isValidDomainEthereum } from '@dimensiondev/web3/utils/isValidDomain';
import { type PropsWithChildren, type ReactNode } from 'react';

import { FilterPopover } from '#/components/FilterPopover.js';
import { useEnsName } from '#/hooks/useEnsName.js';

function formatAccountName(account?: string) {
    if (!account) return account;
    if (isValidAddressEthereum(account) || isValidAddressSolana(account)) return formatAddress(account, 4);
    if (isValidDomainEthereum(account)) return account;
    return `@${account}`;
}

function ShareAccountsPopoverItem({
    icon,
    name,
    onClick,
    disabled = false,
}: {
    icon: ReactNode;
    name: string;
    onClick: (name: string) => void;
    disabled?: boolean;
}) {
    const { data: ensName } = useEnsName(name, isValidAddressEthereum(name));

    return (
        <ClickableArea
            className={cn('shrink-0', {
                'cursor-pointer': !disabled,
                'opacity-40': disabled,
            })}
            onClick={() => {
                onClick(name);
            }}
        >
            <div className="box-content flex h-12 items-center justify-between px-3 hover:bg-bg">
                <div className="flex items-center gap-2 text-main">
                    {icon}
                    <span className="font-bold text-main">{formatAccountName(ensName ?? name)}</span>
                </div>
            </div>
        </ClickableArea>
    );
}

interface ShareAccountsPopoverProps extends PropsWithChildren {
    accounts: Array<{ icon: ReactNode; name: string }>;
    onSelect: (name: string) => void;
    className?: string;
    selected?: string;
}

export function ShareAccountsPopover({ accounts, children, onSelect, className, selected }: ShareAccountsPopoverProps) {
    return (
        <FilterPopover
            panelChrome={false}
            panelProps={{ anchor: 'bottom', portal: true, modal: true }}
            buttonProps={{
                className: cn(
                    'flex cursor-pointer gap-1 rounded text-main focus:outline-none focus-visible:ring-2 focus-visible:ring-highlight disabled:cursor-default',
                    className,
                ),
            }}
            button={children}
            panelClassName="absolute bottom-full right-0 z-10 w-[280px] -translate-y-3"
        >
            {({ close }) => (
                <div className="flex flex-col gap-2 overflow-y-auto rounded-lg bg-lightBottom py-3 text-medium shadow-popover dark:border dark:border-line dark:bg-darkBottom dark:shadow-none">
                    {accounts.map(({ icon, name }) => (
                        <ShareAccountsPopoverItem
                            key={name}
                            icon={icon}
                            name={name}
                            disabled={selected === name}
                            onClick={(name: string) => {
                                onSelect(name);
                                close();
                            }}
                        />
                    ))}
                </div>
            )}
        </FilterPopover>
    );
}
