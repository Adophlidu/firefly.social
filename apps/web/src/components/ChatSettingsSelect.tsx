'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MenuListItem } from '@dimensiondev/ui/MenuListItem';
import { MenuButton, MenuItem } from '@headlessui/react';
import type { ReactNode } from 'react';

import { MoreActionMenu } from '#/components/MoreActionMenu.js';

export interface SettingsSelectOption<T extends string> {
    value: T;
    label: ReactNode;
    description?: ReactNode;
}

/** A compact single-select dropdown for the control side of a ChatSettingsRow. */
export function SettingsSelect<T extends string>({
    label,
    value,
    options,
    onChange,
}: {
    label: string;
    value: T;
    options: ReadonlyArray<SettingsSelectOption<T>>;
    onChange: (value: T) => void;
}) {
    const selected = options.find((option) => option.value === value);

    return (
        <MoreActionMenu
            loginRequired={false}
            menuButton={
                <MenuButton
                    aria-label={label}
                    className="flex h-8 items-center gap-1 rounded-lg border border-main/40 px-3 text-medium text-main hover:bg-lightBg"
                >
                    {selected?.label}
                    <ChevronDownIcon width={14} height={14} className="text-second" aria-hidden />
                </MenuButton>
            }
        >
            {({ close }) => (
                <MenuGroup dense className="min-w-[180px]">
                    {options.map((option) => (
                        <MenuItem key={option.value}>
                            <button
                                type="button"
                                className="block w-full text-left data-[focus]:bg-bg"
                                onClick={() => {
                                    close();
                                    if (option.value !== value) onChange(option.value);
                                }}
                            >
                                <MenuListItem
                                    title={option.label}
                                    description={option.description}
                                    trailing={
                                        option.value === value ? (
                                            <CheckIcon className="size-4 shrink-0 text-highlight" />
                                        ) : undefined
                                    }
                                />
                            </button>
                        </MenuItem>
                    ))}
                </MenuGroup>
            )}
        </MoreActionMenu>
    );
}
