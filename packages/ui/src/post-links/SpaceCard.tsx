import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { type ComponentType, memo, type ReactNode } from 'react';

import { LoadingIcon } from '#/LoadingIcon.js';

export interface SpaceCardLinkProps {
    href: string;
    target?: string;
    rel?: string;
    className?: string;
    children?: ReactNode;
}

export interface SpaceCardTag {
    /** Optional leading glyph, e.g. a microphone or calendar icon. */
    icon?: ReactNode;
    label: ReactNode;
}

export interface SpaceCardHost {
    name: ReactNode;
    /** Avatar slot — the app passes its `<Avatar>` (18×18). */
    avatar: ReactNode;
    /** Verified-badge slot — the app passes its `ProfileVerifyBadge`. */
    badge?: ReactNode;
}

export interface SpaceCardProps {
    /** External permalink for the Space (e.g. https://x.com/i/spaces/:id). */
    href: string;
    title: ReactNode;
    /** State / participant pills shown above the title. */
    tags: SpaceCardTag[];
    host?: SpaceCardHost;
    className?: string;
    LinkComponent: ComponentType<SpaceCardLinkProps>;
}

const SURFACE = 'flex w-full flex-col space-y-3 rounded-2xl bg-purple p-4 text-white';
const PILL = 'flex items-center rounded-lg bg-[rgba(24,26,32,0.5)] px-2 py-1 text-xs font-semibold leading-4';

/**
 * Centered purple surface shared by the non-content states (loading, error,
 * empty, auth fallback). The app fills it with its own i18n copy and retry
 * control; see apps/web `components/Posts/TweetSpace.tsx`.
 */
export const SpaceCardShell = memo<{ className?: string; children: ReactNode }>(function SpaceCardShell({
    className,
    children,
}) {
    return (
        <div
            className={classNames(
                'bg-purple mt-3 flex min-h-[128px] w-full flex-col items-center justify-center space-y-3 rounded-2xl p-4 text-white',
                className,
            )}
        >
            {children}
        </div>
    );
});

/** Loading state for the Space card — no i18n, safe to keep in the package. */
export const SpaceCardLoading = memo<{ className?: string }>(function SpaceCardLoading({ className }) {
    return (
        <SpaceCardShell className={className}>
            <LoadingIcon />
        </SpaceCardShell>
    );
});

/**
 * Presentational X/Twitter Space embed for a timeline post. The app owns the
 * `getSpace` fetch, the login guard, and the tag-string composition —
 * see apps/web `components/Posts/TweetSpace.tsx`.
 */
export const SpaceCard = memo<SpaceCardProps>(function SpaceCard({
    href,
    title,
    tags,
    host,
    className,
    LinkComponent,
}) {
    return (
        <LinkComponent
            href={href}
            target="_blank"
            rel="noreferrer noopener"
            className={classNames('mt-3', SURFACE, className)}
        >
            {tags.length ? (
                <div className="flex items-center space-x-1">
                    {tags.map((tag, index) => (
                        <div className={PILL} key={index}>
                            {tag.icon ? <span className="mr-1 flex size-4 items-center">{tag.icon}</span> : null}
                            {tag.label}
                        </div>
                    ))}
                </div>
            ) : null}
            <h3 className="line-clamp-2 min-h-6 text-lg font-bold leading-6">{title}</h3>
            {host ? (
                <div className="flex h-6 items-center leading-6">
                    <span className="mr-2 flex size-[18px] shrink-0">{host.avatar}</span>
                    <span className="text-medium mr-1 truncate font-bold leading-5">{host.name}</span>
                    {host.badge ? (
                        <span className="flex shrink-0 items-center space-x-1 sm:mr-2">{host.badge}</span>
                    ) : null}
                    <div className="flex items-center space-x-1 rounded-lg bg-[rgba(24,26,32,0.5)] px-2 text-xs font-semibold leading-[18px]">
                        <Trans>Host</Trans>
                    </div>
                </div>
            ) : null}
        </LinkComponent>
    );
});
