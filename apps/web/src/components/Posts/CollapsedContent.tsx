'use client';

import { CollapsedContent as GenericCollapsedContent } from '@dimensiondev/ui/CollapsedContent';
import { Trans } from '@lingui/react/macro';
import { type HTMLProps, memo } from 'react';

interface Props extends HTMLProps<HTMLDivElement> {
    authorMuted?: boolean;
    isQuote: boolean;
}

export const CollapsedContent = memo<Props>(function CollapsedContent({ isQuote, authorMuted: muted, ...rest }) {
    return (
        <GenericCollapsedContent
            isQuote={isQuote}
            authorMuted={muted}
            text={muted ? <Trans>The author is muted by you.</Trans> : <Trans>Post has been deleted</Trans>}
            {...rest}
        />
    );
});
