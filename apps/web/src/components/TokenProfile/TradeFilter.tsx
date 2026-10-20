'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { FilterIcon } from '@dimensiondev/icons/FilterIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { MenuItem } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';

import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import type { TradeRecord } from '#/types/token.js';

interface Props {
    value: TradeRecord['type'] | undefined;
    onChange: (value: TradeRecord['type'] | undefined) => void;
}

const options = [
    {
        id: 'all',
        value: undefined,
        label: <Trans>All</Trans>,
    },
    {
        id: 'buy',
        value: 'buy',
        label: <Trans>Buy</Trans>,
    },
    {
        id: 'sell',
        value: 'sell',
        label: <Trans>Sell</Trans>,
    },
] as const;

export function TradeFilter({ value, onChange }: Props) {
    return (
        <MoreActionMenu
            className="z-10"
            loginRequired={false}
            buttonProps={{ 'aria-label': t`Filter` }}
            button={
                <Tooltip content={<Trans>Filter</Trans>} placement="top">
                    <FilterIcon width={20} height={20} className="text-secondary" />
                </Tooltip>
            }
        >
            {({ close }) => (
                <MenuGroup>
                    {options.map((option) => (
                        <MenuItem key={option.id}>
                            <MenuButton
                                className="min-w-[160px]"
                                onClick={() => {
                                    onChange(option.value);
                                    close();
                                }}
                            >
                                <span className="font-bold leading-[22px] text-main">{option.label}</span>
                                {value === option.value ? (
                                    <CheckIcon width={18} height={18} className="!ml-auto text-highlight" />
                                ) : null}
                            </MenuButton>
                        </MenuItem>
                    ))}
                </MenuGroup>
            )}
        </MoreActionMenu>
    );
}
