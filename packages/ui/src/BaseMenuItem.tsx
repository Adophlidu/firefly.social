import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import type { ComponentType, HTMLProps, ReactElement, ReactNode } from 'react';

export interface BaseMenuItemLinkProps extends Omit<HTMLProps<HTMLAnchorElement>, 'href'> {
    href: string;
    /** Forwarded to next/link's `prefetch` prop when `LinkComponent` supports it. */
    prefetch?: boolean | null;
}

export interface BaseMenuItemProps extends HTMLProps<HTMLAnchorElement> {
    isSelected: boolean;
    collapsed: boolean;
    menuName: ReactNode;
    icon: ReactElement;
    LinkComponent: ComponentType<BaseMenuItemLinkProps>;
    /** Forwarded to next/link's `prefetch` prop when `LinkComponent` supports it. */
    prefetch?: boolean | null;
}

export function BaseMenuItem({
    isSelected,
    collapsed,
    href,
    icon,
    menuName,
    LinkComponent,
    prefetch,
    ...rest
}: BaseMenuItemProps) {
    return href ? (
        <LinkComponent
            {...rest}
            prefetch={prefetch}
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
        </LinkComponent>
    ) : null;
}
