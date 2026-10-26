'use client';

import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { QuestionCircleIcon } from '@dimensiondev/icons/QuestionCircleIcon';
import { CopyTextButton } from '@dimensiondev/ui/CopyTextButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MenuListItem } from '@dimensiondev/ui/MenuListItem';
import { getChainInfo } from '@dimensiondev/web3/chains/getChainInfo';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { MenuItem, type MenuItemsProps } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { type CSSProperties, memo, type PropsWithChildren } from 'react';

import { Image } from '#/components/Image.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import type { Contract } from '#/providers/types/Trending.js';

interface Props extends PropsWithChildren {
    contracts: Contract[];
    onSelect?: (contract: Contract) => void;
    menuAnchor?: MenuItemsProps['anchor'];
}

export const ContractList = memo<Props>(function ContractList({
    contracts,
    onSelect,
    menuAnchor = 'top end',
    children,
}) {
    return (
        <MoreActionMenu
            loginRequired={false}
            tooltip={children ? undefined : <Trans>More</Trans>}
            button={children ?? <MoreIcon className="text-secondary" width={16} height={16} />}
            buttonProps={{ as: 'div', className: 'active:!scale-100' }}
        >
            <MenuGroup
                style={{ '--anchor-max-height': '225px' } as CSSProperties}
                dense
                className="max-h-[225px] overflow-y-auto"
                data-hide-scrollbar
                anchor={menuAnchor}
            >
                {contracts.map((contract) => {
                    const chain = getChainInfo(contract.runtime, contract.chainId);
                    const name = contract.chainName || contract.runtime || chain?.name;
                    const icon = contract.icon_url || chain?.icon;

                    return (
                        <MenuItem key={contract.address}>
                            {({ close }) => (
                                <MenuListItem
                                    icon={
                                        icon ? (
                                            <Image
                                                src={icon}
                                                className="shrink-0"
                                                alt={name || ''}
                                                width={16}
                                                height={16}
                                            />
                                        ) : (
                                            <QuestionCircleIcon className="ml-1 text-second" width={16} height={16} />
                                        )
                                    }
                                    title={<span className="capitalize">{name}</span>}
                                    description={
                                        <span data-address={contract.address}>
                                            {formatAddress(contract.address, 4)}
                                        </span>
                                    }
                                    trailing={
                                        <CopyTextButton
                                            text={contract.address}
                                            onCopied={() => enqueueSuccessMessage(t`Copied`)}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                            }}
                                        />
                                    }
                                    onClick={() => {
                                        onSelect?.(contract);
                                        close();
                                    }}
                                />
                            )}
                        </MenuItem>
                    );
                })}
            </MenuGroup>
        </MoreActionMenu>
    );
});
