'use client';

import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

interface Props {
    onClick: () => void;
}

/** Ends a list that grows with the page on phones, so no list there needs a scroller of its own. */
export const PerpsShowMoreButton = memo(function PerpsShowMoreButton({ onClick }: Props) {
    return (
        <button
            type="button"
            className="flex h-11 w-full shrink-0 items-center justify-center text-[13px] font-semibold text-highlight outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-highlight"
            onClick={onClick}
        >
            <Trans>Show more</Trans>
        </button>
    );
});
