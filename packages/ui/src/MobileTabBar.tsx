'use client';

import type { IconComponent } from '@dimensiondev/icons/createIcon';
import { cn } from '@dimensiondev/utils/cn';
import { handleTabReselect } from '@dimensiondev/utils/scrollTabListToTop';
import { type ComponentType, memo, type MouseEvent, type ReactNode } from 'react';

import { CountBadge } from '#/CountBadge.js';

export interface MobileTabBarLinkProps {
    href: string;
    className?: string;
    'aria-label'?: string;
    'aria-current'?: 'page';
    onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
    children?: ReactNode;
}

export interface MobileTabBarItem {
    key: string;
    /** Accessible name; the bar shows icons only. */
    label: string;
    icon: IconComponent;
    /** Navigates through `LinkComponent`. */
    href?: string;
    /** Runs instead of navigating, e.g. to open the wallet panel. Ignored when `href` is set. */
    onClick?: () => void;
    /** An unread count, or `true` for a dot. Visual only: fold the count into `label` for screen readers. */
    badge?: number | boolean;
    /** Brand-filled, for the one call to action in the bar (signed-out Sign in). */
    prominent?: boolean;
}

export interface MobileTabBarProps {
    items: MobileTabBarItem[];
    activeKey?: string;
    /** The app's router link; keeps the component router-free. */
    LinkComponent: ComponentType<MobileTabBarLinkProps>;
    /** Glass background and dimmed icons, for while the page scrolls down. */
    translucent?: boolean;
    /** Accessible name of the navigation landmark. */
    label: string;
    className?: string;
}

const CELL_CLASS_NAME = 'flex h-14 min-w-0 flex-1 items-center justify-center outline-none';

/** The fixed bottom navigation of the mobile shell: one icon per destination, 56px plus the home-indicator inset. */
export const MobileTabBar = memo(function MobileTabBar({
    items,
    activeKey,
    LinkComponent,
    translucent = false,
    label,
    className,
}: MobileTabBarProps) {
    return (
        <nav
            aria-label={label}
            // Lets other fixed chrome step aside with `:has([data-mobile-tab-bar])`.
            data-mobile-tab-bar=""
            data-translucent={translucent ? '' : undefined}
            className={cn(
                'border-line fixed inset-x-0 bottom-0 z-40 flex border-t pb-[env(safe-area-inset-bottom)] transition-colors duration-200 motion-reduce:transition-none',
                translucent ? 'bg-primaryBottom/60 backdrop-blur-xl backdrop-saturate-150' : 'bg-primaryBottom',
                className,
            )}
        >
            {items.map((item) => {
                const active = item.key === activeKey;
                const dimmed = translucent ? !active : false;
                const content = <TabGlyph item={item} active={active} dimmed={dimmed} />;

                if (item.href) {
                    return (
                        <LinkComponent
                            key={item.key}
                            href={item.href}
                            aria-label={item.label}
                            aria-current={active ? 'page' : undefined}
                            // Tapping the current destination again jumps the page back to the top.
                            onClick={active ? (event) => handleTabReselect(event) : undefined}
                            className={cn(CELL_CLASS_NAME, 'group')}
                        >
                            {content}
                        </LinkComponent>
                    );
                }

                return (
                    <button
                        key={item.key}
                        type="button"
                        aria-label={item.label}
                        aria-current={active ? 'page' : undefined}
                        className={cn(CELL_CLASS_NAME, 'group')}
                        onClick={item.onClick}
                    >
                        {content}
                    </button>
                );
            })}
        </nav>
    );
});

interface TabGlyphProps {
    item: MobileTabBarItem;
    active: boolean;
    dimmed: boolean;
}

function TabGlyph({ item, active, dimmed }: TabGlyphProps) {
    const Icon = item.icon;
    return (
        <span
            className={cn(
                'group-focus-visible:ring-fireflyBrand relative flex h-9 w-14 items-center justify-center rounded-full transition-[background-color,color,opacity] duration-200 group-focus-visible:ring-2 motion-reduce:transition-none',
                item.prominent
                    ? 'bg-fireflyBrand text-white'
                    : active
                      ? 'bg-lightBg text-main'
                      : 'text-second group-active:bg-lightBg',
                { 'opacity-60': dimmed },
            )}
        >
            <Icon variant={active ? 'filled' : 'outline'} width={24} height={24} />
            {typeof item.badge === 'number' ? (
                <CountBadge count={item.badge} aria-hidden className="absolute -top-0.5 left-1/2 ml-1" />
            ) : item.badge ? (
                <span aria-hidden className="bg-fireflyBrand absolute left-1/2 top-1 ml-2 size-2 rounded-full" />
            ) : null}
        </span>
    );
}
