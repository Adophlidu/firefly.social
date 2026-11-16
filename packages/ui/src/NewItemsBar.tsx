'use client';

import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Plural } from '@lingui/react/macro';
import { memo } from 'react';

export interface NewItemsBarProps {
    count: number;
    onClick: () => void;
    className?: string;
}

/** Full-width "Show N posts" row that sits at the top of a list. */
export const NewItemsBar = memo(function NewItemsBar({ count, onClick, className }: NewItemsBarProps) {
    return (
        <ClickableButton
            className={cn(
                'border-line text-highlight hover:bg-bg flex h-[52px] w-full items-center justify-center border-b text-[15px] font-medium',
                className,
            )}
            onClick={onClick}
        >
            <Plural value={count} one="Show # post" other="Show # posts" />
        </ClickableButton>
    );
});
