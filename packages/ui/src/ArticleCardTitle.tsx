import { classNames } from '@dimensiondev/utils/classNames';
import { createElement, memo, type ReactNode } from 'react';

export interface ArticleCardTitleProps {
    title: ReactNode;
    /** Extra classes for the heading — pass a size such as `text-[18px]` or `text-base`. */
    className?: string;
    /** Safari on Apple ignores `line-clamp` height; pass `IS_SAFARI && IS_APPLE` to cap it. */
    clampHeightFallback?: boolean;
    /** Heading tag. `div` for cards embedded on a page that already owns its `h1` (e.g. X articles). */
    as?: 'h1' | 'div';
}

/** Two-line clamped headline shared by the article timeline cards. */
export const ArticleCardTitle = memo(function ArticleCardTitle({
    title,
    className,
    clampHeightFallback,
    as = 'h1',
}: ArticleCardTitleProps) {
    return createElement(
        as,
        {
            className: classNames(
                'line-clamp-2 text-left font-bold leading-5',
                clampHeightFallback ? 'max-h-[40px]' : undefined,
                className,
            ),
        },
        title,
    );
});
