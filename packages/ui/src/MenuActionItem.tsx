'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuListItem } from '@dimensiondev/ui/MenuListItem';
import { cn } from '@dimensiondev/utils/cn';
import { MenuItem } from '@headlessui/react';
import type { ReactNode } from 'react';

interface MenuActionItemProps {
    icon?: ReactNode;
    /** Red text, for an action that deletes or disconnects something. */
    danger?: boolean;
    disabled?: boolean;
    onSelect: () => void;
    children: ReactNode;
}

/** One verb in an action menu (`MoreActionMenu` + `MenuGroup`): closes the menu, then runs `onSelect`. */
export function MenuActionItem({ icon, danger = false, disabled = false, onSelect, children }: MenuActionItemProps) {
    return (
        <MenuItem disabled={disabled}>
            {({ close }) => (
                <MenuButton
                    disabled={disabled}
                    className={cn('text-medium w-full text-left font-bold', danger ? 'text-danger' : 'text-main')}
                    onClick={() => {
                        close();
                        onSelect();
                    }}
                >
                    {icon}
                    <span>{children}</span>
                </MenuButton>
            )}
        </MenuItem>
    );
}

interface MenuOptionItemProps {
    title: ReactNode;
    selected: boolean;
    onSelect: () => void;
}

/** One option in a single-select list menu (`MenuGroup dense`); the current one gets a check mark. */
export function MenuOptionItem({ title, selected, onSelect }: MenuOptionItemProps) {
    return (
        <MenuItem>
            {({ close }) => (
                <MenuListItem
                    title={title}
                    trailing={selected ? <CheckIcon className="text-highlight size-4 shrink-0" /> : undefined}
                    onClick={() => {
                        close();
                        if (!selected) onSelect();
                    }}
                />
            )}
        </MenuItem>
    );
}
