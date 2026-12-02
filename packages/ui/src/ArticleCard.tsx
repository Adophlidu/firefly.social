import { cn } from '@dimensiondev/utils/cn';
import type { ComponentType, MouseEvent, ReactNode } from 'react';

import { ARTICLE_COVER_FRAME_CLASSNAME } from '#/ArticleExcerptPreview.js';
import { ClickableButton } from '#/ClickableButton.js';

export interface ArticleCardLinkProps {
    href: string;
    className?: string;
    target?: string;
    rel?: string;
    prefetch?: boolean;
    'aria-label'?: string;
    onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
    children?: ReactNode;
}

export interface ArticleCardProps {
    /** Hero image node. When present the excerpt is hidden, matching a timeline card with a cover. */
    cover?: ReactNode;
    /** Clamped headline — pass `<ArticleCardTitle>`. */
    title: ReactNode;
    /** Inline body preview, shown only when there is no cover. */
    excerpt?: ReactNode;
    /** Author row. */
    author: ReactNode;
    /** Trailing actions, revealed at >=619px. */
    actions?: ReactNode;
    className?: string;
    /** Overlay-button variant — a button covering the card, named by `ariaLabel`. Takes precedence over `href`. */
    onClick?: () => void;
    /** Overlay-link variant — an absolutely positioned anchor covering the card. */
    href?: string;
    ariaLabel?: string;
    onHrefClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
    /** Required with `href`; injected so this package stays framework-agnostic. */
    LinkComponent?: ComponentType<ArticleCardLinkProps>;
}

const CARD_CLASSNAME =
    'relative mt-[6px] flex flex-col gap-2 rounded-2xl border border-secondaryLine bg-bg p-3 text-left text-main';

/**
 * Presentational shell for an article card on a timeline. The app wires cover
 * image, author, actions, and its own link component; see
 * apps/web `components/Article/ArticleBody.tsx`. Not memoized — every prop is a
 * freshly built element, so a shallow compare would never skip a render.
 */
export function ArticleCard({
    cover,
    title,
    excerpt,
    author,
    actions,
    className,
    onClick,
    href,
    ariaLabel,
    onHrefClick,
    LinkComponent,
}: ArticleCardProps) {
    const body = (
        <>
            {cover ? <div className={cn('mb-3', ARTICLE_COVER_FRAME_CLASSNAME)}>{cover}</div> : null}
            {title}
            {cover ? null : excerpt}
            <div className="flex min-w-0 items-center justify-between">
                {author}
                <div className="hidden h-7 shrink-0 min-[619px]:block">{actions}</div>
            </div>
        </>
    );

    if (onClick) {
        // A sibling button rather than a clickable wrapper: the card holds author links and action
        // buttons, which cannot nest inside a <button>, and a clickable <article> is mouse-only.
        // The card still swallows clicks, as before, so a click on an inner link (the author) does not
        // also fire a clickable ancestor such as a notification row.
        return (
            <article className={cn(CARD_CLASSNAME, className)} onClick={(event) => event.stopPropagation()}>
                {body}
                <ClickableButton
                    type="button"
                    className="absolute inset-0 z-0 rounded-2xl"
                    aria-label={ariaLabel}
                    onClick={() => onClick()}
                />
            </article>
        );
    }

    return (
        <div className={cn(CARD_CLASSNAME, className)}>
            {body}
            {href && LinkComponent ? (
                <LinkComponent
                    className="absolute inset-0 z-0"
                    href={href}
                    target="_blank"
                    rel="noreferrer noopener"
                    prefetch={false}
                    onClick={onHrefClick}
                    aria-label={ariaLabel}
                />
            ) : null}
        </div>
    );
}
