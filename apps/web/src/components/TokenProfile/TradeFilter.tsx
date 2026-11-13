'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { FilterIcon } from '@dimensiondev/icons/FilterIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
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
            // a 36px box around the 24px glyph, not a bare 20px icon (#11829 PG5)
            buttonProps={{ 'aria-label': t`Filter`, className: 'flex size-9 items-center justify-center rounded-lg' }}
            tooltip={<Trans>Filter</Trans>}
            button={<FilterIcon width={24} height={24} className="text-main" />}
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
