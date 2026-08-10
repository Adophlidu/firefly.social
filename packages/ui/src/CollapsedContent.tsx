import EyeSlash from '@dimensiondev/assets/eye-slash.svg';
import TrashIcon from '@dimensiondev/assets/trash.svg';
import { classNames } from '@dimensiondev/utils';
import { type HTMLProps, memo, type ReactNode } from 'react';

export interface CollapsedContentProps extends HTMLProps<HTMLDivElement> {
    authorMuted?: boolean;
    isQuote: boolean;
    text: ReactNode;
}

export const CollapsedContent = memo<CollapsedContentProps>(function CollapsedContent({
    isQuote,
    authorMuted: muted,
    text,
    ...rest
}) {
    return (
        <div {...rest}>
            <div
                className={classNames(
                    'border-primaryMain text-medium flex items-center gap-1 rounded-lg py-[6px]',
                    isQuote ? '' : 'border px-3',
                )}
            >
                {muted ? <EyeSlash width={16} height={16} /> : <TrashIcon width={16} height={16} />}
                {text}
            </div>
        </div>
    );
});
