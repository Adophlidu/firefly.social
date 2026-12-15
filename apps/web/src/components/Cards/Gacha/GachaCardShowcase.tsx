'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { splitCardName } from '@dimensiondev/renaiss/getCardDisplayName';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';
import urlcat from 'urlcat';

import { CardImage } from '#/components/Cards/shared/CardImage.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { useCopyText } from '#/hooks/useCopyText.js';
import { useShareUrl } from '#/hooks/useShareUrl.js';

const ShareCardButton = memo(function ShareCardButton({ tokenId }: { tokenId: string }) {
    const { t } = useLingui();
    const url = useShareUrl(urlcat(SITE_URL, RouteResolver.card(tokenId)));
    const [, copy] = useCopyText(url);

    return (
        <button
            type="button"
            aria-label={t`Copy card link`}
            className="absolute right-2.5 top-2.5 flex items-center justify-center rounded-full border border-white/10 bg-[#14171A] p-1.5 text-white outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-white"
            onClick={() => copy()}
        >
            <ShareIcon width={14} height={14} />
        </button>
    );
});

interface GachaCardShowcaseProps {
    card: { tokenId: string | null; name: string | null; frontImageUrl: string | null };
    onClose: () => void;
    /** The right column: headline, card names, offer. */
    children: ReactNode;
    /** Between the columns and the footer, e.g. the draw pager. */
    pager?: ReactNode;
    footer: ReactNode;
}

/** The 576px shell of the gacha result and buyback success modals: close, card image with share, details, footer. */
export const GachaCardShowcase = memo(function GachaCardShowcase({
    card,
    onClose,
    children,
    pager,
    footer,
}: GachaCardShowcaseProps) {
    return (
        <div
            className="relative z-10 flex max-h-[calc(100dvh-32px)] w-[576px] max-w-[calc(100vw-32px)] flex-col overflow-y-auto rounded-2xl bg-primaryBottom text-left shadow-popover"
            onClick={stopPropagation}
        >
            <div className="flex items-center px-5 py-4">
                <CloseButton onClick={onClose} />
            </div>
            <div className="flex flex-col gap-4 px-5 pb-5">
                <div className="flex flex-col items-stretch gap-4 md:flex-row">
                    {/* `data-gacha-result-card`: where the rip stage's card lands (`RIP_HANDOFF_TARGET`). */}
                    <div
                        data-gacha-result-card
                        className="relative mx-auto w-full max-w-[292px] shrink-0 md:mx-0 md:max-w-none md:flex-1"
                    >
                        <CardImage
                            src={card.frontImageUrl}
                            alt={card.name ?? ''}
                            className="aspect-square w-full"
                            sizes="(max-width: 768px) 80vw, 292px"
                            priority
                        />
                        {card.tokenId ? <ShareCardButton tokenId={card.tokenId} /> : null}
                    </div>
                    <div className="flex flex-col items-center justify-between gap-4 text-center md:flex-1">
                        {children}
                    </div>
                </div>
                {pager}
                <div className="flex flex-col-reverse gap-3 md:flex-row md:gap-4">{footer}</div>
            </div>
        </div>
    );
});

interface GachaCardNamesProps {
    setName: string | null;
    name: string | null;
}

export function GachaCardNames({ setName, name }: GachaCardNamesProps) {
    const { series, title } = name ? splitCardName(name, setName) : { series: setName, title: null };
    return (
        <div className="flex w-full flex-col gap-1">
            {series ? <p className="text-xs font-medium leading-4 text-third">{series}</p> : null}
            {title ? <p className="text-sm font-semibold leading-5 text-main">{title}</p> : null}
        </div>
    );
}

export const GACHA_SECONDARY_BUTTON_CLASS =
    'flex h-[52px] items-center justify-center rounded-full bg-bg px-6 text-base font-medium leading-6 text-main transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50';

export const GACHA_PRIMARY_BUTTON_CLASS =
    'flex h-[52px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#6B56D6] to-[#EC4E9D] px-6 text-base font-medium leading-6 text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60';
