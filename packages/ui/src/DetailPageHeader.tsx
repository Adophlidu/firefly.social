'use client';

import { BackButton } from '@dimensiondev/ui/BackButton';
import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

export interface DetailPageHeaderProps {
    title?: ReactNode;
    /** Called by the back arrow; the app supplies its own navigation. Omit to hide the arrow. */
    onBack?: () => void;
    /**
     * Replaces the back arrow on the left (e.g. a menu button on a top-level destination that has no
     * NavigatorBar). When set, `onBack` is ignored.
     */
    leading?: ReactNode;
    /** Right-side controls, normally `IconButton`s; they inherit `text-main`. */
    actions?: ReactNode;
    /** Bottom border, on by default. Turn it off when tabs or a cover right below draw their own edge (profile, post engagements). */
    bordered?: boolean;
    /** Pinned to the top, on by default. Turn it off when a parent container is the sticky element. */
    sticky?: boolean;
    /**
     * Round outlined buttons in a 64px bar (the Firefly profile design). The back arrow follows on its own;
     * give the actions DETAIL_PAGE_HEADER_OUTLINED_ACTION_CLASS_NAME.
     */
    outlined?: boolean;
    className?: string;
}

/** The round outlined button box of an `outlined` header, for the back arrow and the actions. */
export const DETAIL_PAGE_HEADER_OUTLINED_ACTION_CLASS_NAME =
    'rounded-full border border-lightLineSecond bg-bg shadow-[0_4px_8px_rgba(0,0,0,0.04)] dark:border-line';

/** The sticky 60px header of a detail page: back arrow and title on the left, icon actions on the right. */
export const DetailPageHeader = memo(function DetailPageHeader({
    title,
    onBack,
    leading,
    actions,
    bordered = true,
    sticky = true,
    outlined = false,
    className,
}: DetailPageHeaderProps) {
    const leftControl = leading ? (
        leading
    ) : onBack ? (
        outlined ? (
            <BackButton
                size="md"
                shape="circle"
                className={DETAIL_PAGE_HEADER_OUTLINED_ACTION_CLASS_NAME}
                onClick={onBack}
            />
        ) : (
            // Pull the 36px box in so the glyph lines up with the page gutter.
            <BackButton className="-ml-1.5" onClick={onBack} />
        )
    ) : null;

    return (
        <header
            className={cn(
                'bg-primaryBottom z-40 flex shrink-0 items-center gap-2 px-4',
                outlined ? 'h-16' : 'h-[60px]',
                {
                    'border-line border-b': bordered,
                    'sticky top-0': sticky,
                },
                className,
            )}
        >
            <div className="flex min-w-0 flex-1 items-center gap-3">
                {leftControl}
                {title ? <h2 className="text-main min-w-0 truncate text-xl font-black leading-6">{title}</h2> : null}
            </div>
            {actions ? (
                <div className={cn('text-main flex shrink-0 items-center', outlined ? 'gap-2' : '-mr-1 gap-1')}>
                    {actions}
                </div>
            ) : null}
        </header>
    );
});
