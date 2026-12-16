'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { cn } from '@dimensiondev/utils/cn';
import type { ComponentType, ReactNode } from 'react';

import { Avatar } from '#/Avatar.js';
import { ClickableArea } from '#/ClickableArea.js';
import { SocialSourceIcon } from '#/SocialSourceIcon.js';

export interface HoverCardLinkProps {
    href: string;
    className?: string;
    prefetch?: boolean;
    tabIndex?: number;
    'aria-hidden'?: boolean;
    children?: ReactNode;
}

/** Injected so this package stays framework-agnostic; apps/web passes its Next `Link`. */
export type HoverCardLinkComponent = ComponentType<HoverCardLinkProps>;

// A border instead of a shadow separates the card from the page in both themes.
// text-lightMain beats Tippy's default white text when the shell sits in a tippy-card.
export const HOVER_CARD_SHELL_CLASS =
    'text-lightMain flex w-[350px] flex-col gap-3 rounded-2xl border border-secondaryLine bg-primaryBottom p-4';

/** Clicks inside the card must not reach the post link that hosts the trigger. */
export function HoverCardShell({ className, children }: { className?: string; children: ReactNode }) {
    return <ClickableArea className={cn(HOVER_CARD_SHELL_CLASS, className)}>{children}</ClickableArea>;
}

export interface HoverCardHeaderProps {
    href: string;
    LinkComponent: HoverCardLinkComponent;
    source: SocialSource;
    title: ReactNode;
    imageUrl?: string;
    subtitle?: ReactNode;
    /** Rendered between the title and the platform icon. */
    badges?: ReactNode;
    /** Picks the dark X glyph. */
    isDark?: boolean;
    /** Replaces the platform icon after the title, for accounts that stand for another product. */
    sourceIcon?: ReactNode;
    /** Drawn over the avatar, e.g. a campaign decoration such as AvatarChristmasHat. */
    avatarOverlay?: ReactNode;
}

export function HoverCardHeader({
    href,
    LinkComponent,
    source,
    title,
    imageUrl,
    subtitle,
    badges,
    isDark,
    sourceIcon,
    avatarOverlay,
}: HoverCardHeaderProps) {
    return (
        <div className="flex items-center gap-3">
            {/* Duplicate of the title link below, so it stays out of the tab order and the accessibility tree. */}
            <LinkComponent href={href} className="shrink-0" aria-hidden tabIndex={-1}>
                <span className="relative block size-14">
                    {imageUrl ? (
                        <Avatar src={imageUrl} alt="" size={56} className="size-14 rounded-full" />
                    ) : (
                        <SocialSourceIcon source={source} size={56} isDark={isDark} className="rounded-full" />
                    )}
                    {avatarOverlay}
                </span>
            </LinkComponent>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex min-w-0 items-center gap-1">
                    <LinkComponent
                        href={href}
                        className="text-lightMain min-w-0 truncate text-base font-bold leading-6 hover:underline"
                    >
                        {title}
                    </LinkComponent>
                    {badges}
                    {sourceIcon ?? <SocialSourceIcon source={source} size={16} isDark={isDark} className="shrink-0" />}
                </div>
                {subtitle ? (
                    <LinkComponent href={href} className="text-secondary truncate text-sm leading-5">
                        {subtitle}
                    </LinkComponent>
                ) : null}
            </div>
        </div>
    );
}

export function HoverCardBio({ children }: { children?: ReactNode }) {
    if (!children) return null;
    return <div className="text-lightMain line-clamp-3 break-words text-sm leading-5">{children}</div>;
}

export interface HoverCardStatProps {
    count: number;
    formattedCount: string;
    label: ReactNode;
    /** Omit for sources whose follow lists have no page. */
    href?: string;
    LinkComponent: HoverCardLinkComponent;
}

export function HoverCardStat({ count, formattedCount, label, href, LinkComponent }: HoverCardStatProps) {
    const content = (
        <data value={count}>
            <span className="text-lightMain font-bold">{formattedCount} </span>
            <span className="text-secondary">{label}</span>
        </data>
    );
    if (!href) return content;
    return (
        <LinkComponent href={href} prefetch={false} className="hover:underline">
            {content}
        </LinkComponent>
    );
}
