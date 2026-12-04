import '#/SidebarMode.css';

import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import type { AnimationEvent, ComponentType, HTMLProps, PointerEvent, ReactElement, ReactNode } from 'react';

export interface BaseMenuItemLinkProps extends Omit<HTMLProps<HTMLAnchorElement>, 'href'> {
    href: string;
    /** Forwarded to next/link's `prefetch` prop when `LinkComponent` supports it. */
    prefetch?: boolean | null;
}

export interface BaseMenuItemProps extends HTMLProps<HTMLAnchorElement> {
    isSelected: boolean;
    /**
     * Icon-only mode: the label leaves the row and `menuName` becomes its tooltip. The row keeps
     * the same box in both modes so its icon stays on one axis while a sidebar animates between
     * them; SidebarMode.css times the label's exit and entrance against that motion.
     */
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
            data-sidebar-mode={collapsed ? 'compact' : 'expanded'}
            onPointerEnter={onPointerEnter}
            onAnimationEnd={onAnimationEnd}
            className={cn(
                // Mobile mirrors X's drawer: larger type and bold labels for thumb reach; desktop keeps
                // the denser rail (selected row only bold).
                'sidebar-nav-link group flex w-full text-xl font-bold leading-7 outline-none md:pl-2 md:text-lg md:font-normal md:leading-6',
                {
                    'md:font-bold': isSelected,
                },
            )}
        >
            {/* min-h keeps the row at the label's height once the label has left the layout, so the menu
                does not shift while the sidebar collapses; the box is then the compact rail's hover target. */}
            <span className="group-focus-visible:ring-highlight flex min-h-12 items-center gap-x-4 rounded-lg px-2 py-3 group-focus-visible:ring-2 md:min-h-10 md:gap-x-3 md:p-2 md:px-4">
                <Tooltip content={menuName} placement="right" disabled={!collapsed}>
                    {icon}
                </Tooltip>
                <span className="sidebar-expanded-only">{menuName}</span>
            </span>
        </LinkComponent>
    ) : null;
}
