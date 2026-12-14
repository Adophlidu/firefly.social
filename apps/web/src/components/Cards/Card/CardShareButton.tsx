'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';
import urlcat from 'urlcat';

import { RouteResolver } from '#/helpers/RouteResolver.js';
import { useCopyText } from '#/hooks/useCopyText.js';
import { useShareUrl } from '#/hooks/useShareUrl.js';

interface CardShareButtonProps {
    tokenId: string;
    className?: string;
}

/** Copies the card detail link (with the sharer param) and toasts "Copied". */
export const CardShareButton = memo(function CardShareButton({ tokenId, className }: CardShareButtonProps) {
    const { t } = useLingui();
    const url = useShareUrl(urlcat(SITE_URL, RouteResolver.card(tokenId)));
    const [, copy] = useCopyText(url);

    return (
        <button
            type="button"
            aria-label={t`Share`}
            className={cn(
                'flex shrink-0 items-center justify-center rounded-full border border-line bg-primaryBottom p-1.5 text-main shadow-[0_4px_8px_rgba(0,0,0,0.04)] outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-main',
                className,
            )}
            onClick={() => copy()}
        >
            <ShareIcon width={20} height={20} />
        </button>
    );
});
