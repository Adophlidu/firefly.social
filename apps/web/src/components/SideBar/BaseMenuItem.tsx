import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import type { HTMLProps, ReactElement, ReactNode } from 'react';

import { Link } from '#/components/Link.js';

interface BaseMenuItemProps extends HTMLProps<HTMLAnchorElement> {
    isSelected: boolean;
    collapsed: boolean;
    menuName: ReactNode;
    icon: ReactElement;
}

export function BaseMenuItem({ isSelected, collapsed, href, icon, menuName, ...rest }: BaseMenuItemProps) {
    return href ? (
        <Link
            {...rest}
            href={href}
            aria-current={isSelected ? 'page' : undefined}
            className={classNames('sidebar-nav-link group flex w-full text-lg leading-6 outline-none', {
                'font-bold': isSelected,
                'justify-center': collapsed,
                'md:pl-2': !collapsed,
            })}
        >
            <span
                className={classNames('flex items-center gap-x-3 rounded-lg', {
                    'size-10 justify-center': collapsed,
                    'bg-bg': collapsed && isSelected,
                    'p-2 md:px-4': !collapsed,
                })}
            >
                {collapsed && icon ? (
                    <Tooltip content={menuName} placement="right">
                        {icon}
                    </Tooltip>
                ) : (
                    icon
                )}
                <span style={{ display: collapsed ? 'none' : 'inline' }}>{menuName}</span>
            </span>
        </Link>
    ) : null;
}
