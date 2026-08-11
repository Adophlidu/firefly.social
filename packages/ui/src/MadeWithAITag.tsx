import MadeWithAIIcon from '@dimensiondev/assets/made-with-ai.svg';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

export interface MadeWithAITagProps {
    className?: string;
}

export const MadeWithAITag = memo(function MadeWithAITag({ className }: MadeWithAITagProps) {
    return (
        <div
            className={classNames(
                'bg-lightBg text-medium text-secondary mt-2 inline-flex w-fit items-center gap-1 rounded-full px-2 py-1 leading-4',
                className,
            )}
        >
            <MadeWithAIIcon width={14} height={14} className="shrink-0" />
            <span>
                <Trans>Made with AI</Trans>
            </span>
        </div>
    );
});
