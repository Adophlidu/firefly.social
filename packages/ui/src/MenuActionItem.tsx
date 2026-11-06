'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuListItem, type MenuListItemProps } from '@dimensiondev/ui/MenuListItem';
import { cn } from '@dimensiondev/utils/cn';
import { MenuItem } from '@headlessui/react';
import type { ReactNode } from 'react';

interface MenuActionItemProps {
    icon?: ReactNode;
    /** Red text, for an action that deletes or disconnects something. */
    danger?: boolean;
    onSelect: () => void;
    children: ReactNode;
}

/** One verb in an action menu (`MoreActionMenu` + `MenuGroup`): closes the menu, then runs `onSelect`. */
export function MenuActionItem({ icon, danger = false, onSelect, children }: MenuActionItemProps) {
    return (
        <MenuItem>
            {({ close }) => (
                <MenuButton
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

interface MenuStayOpenItemProps extends Omit<MenuListItemProps, 'onClick' | 'onKeyDown' | 'onMouseEnter' | 'onSelect'> {
    /** Called with the row. The menu stays open, so a filter can take several choices. */
    onSelect: (row: HTMLDivElement) => void;
    onHover?: (row: HTMLDivElement) => void;
}

/**
 * A list-menu row that does not dismiss the menu. Headless closes on item click,
 * and again when Enter or Space reaches the panel, unless the click prevents
 * default and the key event stops before the panel.
 */
export function MenuStayOpenItem({ onSelect, onHover, ...rest }: MenuStayOpenItemProps) {
    const select = (event: {
        preventDefault: () => void;
        stopPropagation: () => void;
        currentTarget: HTMLDivElement;
    }) => {
        event.preventDefault();
        event.stopPropagation();
        onSelect(event.currentTarget);
    };
    return (
        <MenuItem>
            <MenuListItem
                {...rest}
                onMouseEnter={onHover ? (event) => onHover(event.currentTarget) : undefined}
                onClick={select}
                onKeyDown={(event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    select(event);
                }}
            />
        </MenuItem>
    );
}
