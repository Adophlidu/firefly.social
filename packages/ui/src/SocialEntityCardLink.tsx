'use client';

import { type SocialSource, Source } from '@dimensiondev/enums';
import { CardSurface } from '@dimensiondev/ui/CardSurface';
import { SocialSourceIcon } from '@dimensiondev/ui/SocialSourceIcon';
import { cn } from '@dimensiondev/utils/cn';
import type { AnchorHTMLAttributes, ReactNode } from 'react';

import type { SocialEntitySource } from '#/socialEntityCardData.js';

const SOURCE: Record<SocialEntitySource, SocialSource> = {
    farcaster: Source.Farcaster,
    lens: Source.Lens,
    twitter: Source.Twitter,
    bsky: Source.Bsky,
};

export interface SocialEntityCardLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children'> {
    href: string;
    /** Tighter card for a user message bubble column. */
    compact?: boolean;
    children: ReactNode;
}

/** Shared shell for the social entity cards: the whole card is one link to the Firefly page. */
export function SocialEntityCardLink({ href, compact, className, children, ...rest }: SocialEntityCardLinkProps) {
    return (
        <CardSurface {...rest} href={href} className={cn('max-w-md', compact ? 'p-2.5' : 'my-4 p-3', className)}>
            {children}
        </CardSurface>
    );
}

export function SocialEntitySourceIcon({ source, size = 14 }: { source: SocialEntitySource; size?: number }) {
    return <SocialSourceIcon source={SOURCE[source]} size={size} className="shrink-0" />;
}
