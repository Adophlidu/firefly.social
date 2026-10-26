'use client';

import { EditSquareIcon } from '@dimensiondev/icons/EditSquareIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { ChainIcon } from '@dimensiondev/ui/ChainIcon';
import { CopyTextButton } from '@dimensiondev/ui/CopyTextButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MenuListItem } from '@dimensiondev/ui/MenuListItem';
import { Menu, MenuItem } from '@headlessui/react';
import { memo } from 'react';

const CONTRACTS = [
    { chainId: 1, name: 'Ethereum', address: '0x4f2b33840227ddd0e28da8d4185d6fa07adfed87', short: '0x4f2b...ed87' },
    {
        chainId: 56,
        name: 'BNB Smart Chain',
        address: '0x1d28d989f9e3ccb8b15d0cec601734514f958e4d',
        short: '0x1d28...8e4d',
    },
    { chainId: 8453, name: 'Base', address: '0x053f6755320d06b8fd6675581b0475b2e32399b1', short: '0x053f...99b1' },
];

export const MenuListItemDemo = memo(function MenuListItemDemo() {
    return (
        <div className="flex flex-wrap items-start gap-6">
            <Menu>
                {/* Use false, not undefined — RSC strips undefined, so MenuGroup's default anchor would portal outside the preview. */}
                <MenuGroup static anchor={false} portal={false} dense>
                    {CONTRACTS.map((contract) => (
                        <MenuItem key={contract.chainId}>
                            <MenuListItem
                                icon={<ChainIcon chainId={contract.chainId} size={16} className="shrink-0" />}
                                title={contract.name}
                                description={contract.short}
                                trailing={
                                    <CopyTextButton text={contract.address} onClick={(e) => e.stopPropagation()} />
                                }
                            />
                        </MenuItem>
                    ))}
                </MenuGroup>
            </Menu>
            <Menu>
                <MenuGroup static anchor={false} portal={false} dense>
                    <MenuItem>
                        <MenuListItem icon={<EditSquareIcon className="size-4 shrink-0" />} title="Edit" />
                    </MenuItem>
                    <MenuItem>
                        <MenuListItem icon={<ShareIcon className="size-4 shrink-0" />} title="Share" />
                    </MenuItem>
                </MenuGroup>
            </Menu>
        </div>
    );
});
