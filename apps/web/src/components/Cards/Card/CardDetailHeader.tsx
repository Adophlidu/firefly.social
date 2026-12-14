'use client';

import { PageRoute } from '@dimensiondev/enums';
import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { CardShareButton } from '#/components/Cards/Card/CardShareButton.js';
import { CARDS_PAGE_BACKGROUND } from '#/components/Cards/shared/cardsSurfaces.js';
import { useComeBack } from '#/hooks/useComeback.js';

interface CardDetailHeaderProps {
    tokenId: string;
    title?: ReactNode;
}

/**
 * `CardsPageHeader` with the share button in place of the wallet entry (the card detail design has
 * only a share icon on the right). Keep the container classes in sync with `CardsPageHeader`.
 */
export const CardDetailHeader = memo(function CardDetailHeader({ tokenId, title }: CardDetailHeaderProps) {
    const { t } = useLingui();
    const comeback = useComeBack(PageRoute.Cards);

    return (
        <div
            className={cn(
                'sticky top-0 z-40 flex h-[60px] items-center justify-between gap-2 px-4 md:h-[72px] md:px-6',
                CARDS_PAGE_BACKGROUND,
            )}
        >
            <div className="flex min-w-0 items-center gap-3">
                <button
                    type="button"
                    aria-label={t`Back`}
                    className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-primaryBottom text-main shadow-[0_4px_8px_rgba(0,0,0,0.04)] outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-main"
                    onClick={comeback}
                >
                    <ChevronLeftIcon width={20} height={20} />
                </button>
                {title ? <h1 className="min-w-0 truncate text-xl font-bold leading-7 text-main">{title}</h1> : null}
            </div>
            <CardShareButton tokenId={tokenId} />
        </div>
    );
});
