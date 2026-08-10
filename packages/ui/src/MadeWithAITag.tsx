import MadeWithAIIcon from '@dimensiondev/assets/made-with-ai.svg';
import { classNames } from '@dimensiondev/utils';
import { memo, type ReactNode } from 'react';

export interface MadeWithAITagProps {
    className?: string;
    children: ReactNode;
}

export const MadeWithAITag = memo(function MadeWithAITag({ className, children }: MadeWithAITagProps) {
    return (
        <div
            className={classNames(
                'bg-lightBg text-medium text-secondary mt-2 inline-flex w-fit items-center gap-1 rounded-full px-2 py-1 leading-4',
                className,
            )}
        >
            <MadeWithAIIcon width={14} height={14} className="shrink-0" />
            <span>{children}</span>
        </div>
    );
});
