import EyeSlash from '@dimensiondev/assets/eye-slash.svg';
import TrashIcon from '@dimensiondev/assets/trash.svg';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { type HTMLProps, memo } from 'react';

export interface CollapsedContentProps extends HTMLProps<HTMLDivElement> {
    authorMuted?: boolean;
    isQuote: boolean;
}

export const CollapsedContent = memo<CollapsedContentProps>(function CollapsedContent({
    isQuote,
    authorMuted: muted,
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
                {muted ? <Trans>The author is muted by you.</Trans> : <Trans>Post has been deleted</Trans>}
            </div>
        </div>
    );
});
