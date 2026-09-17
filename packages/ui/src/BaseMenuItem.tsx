import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import type { AnimationEvent, ComponentType, HTMLProps, PointerEvent, ReactElement, ReactNode } from 'react';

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
    // Drives the one-shot hover motion of a SidebarMenuIcon inside the row (see SidebarMenuIcon.css):
    // the flag goes on at pointer enter and comes off when the glyph's animation ends, never at
    // pointer leave, so a quick pass over the menu still lets every glyph finish its move.
    const onPointerEnter = (event: PointerEvent<HTMLAnchorElement>) => {
        rest.onPointerEnter?.(event);
        if (event.pointerType === 'touch') return;
        if (!event.currentTarget.querySelector('.sidebar-menu-icon')) return;
        event.currentTarget.setAttribute('data-icon-playing', '');
    };
    const onAnimationEnd = (event: AnimationEvent<HTMLAnchorElement>) => {
        rest.onAnimationEnd?.(event);
        if (!(event.target instanceof Element) || !event.target.closest('.sidebar-menu-icon')) return;
        event.currentTarget.removeAttribute('data-icon-playing');
    };

    return href ? (
        <LinkComponent
            {...rest}
            prefetch={prefetch}
            href={href}
            aria-current={isSelected ? 'page' : undefined}
            onPointerEnter={onPointerEnter}
            onAnimationEnd={onAnimationEnd}
            className={classNames('sidebar-nav-link group flex w-full text-lg leading-6 outline-none', {
                'font-bold': isSelected,
                'justify-center': collapsed,
                'md:pl-2': !collapsed,
            })}
        >
            <span
                className={classNames('flex items-center gap-x-3 rounded-lg', {
                    'size-10 justify-center': collapsed,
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
