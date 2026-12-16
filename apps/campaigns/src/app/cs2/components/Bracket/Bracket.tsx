'use client';

import { cn } from '@dimensiondev/utils/cn';
import { delay } from '@dimensiondev/utils/delay';
import { useTranslations } from 'next-intl';
import { memo, useState } from 'react';

import { PlayoffsView } from '#/app/cs2/components/Bracket/PlayoffsView.js';
import { SwissStageView } from '#/app/cs2/components/Bracket/SwissStageView.js';
import { FireflyLink } from '#/app/cs2/components/FireflyLink.js';
import { SectionTitle } from '#/app/cs2/components/SectionTitle.js';
import {
    BRACKET_STAGES,
    type BracketStageId,
    CS2_CATEGORY_PATH,
    resolveDefaultStage,
} from '#/app/cs2/constants/cs2Config.js';
import { openCs2Games } from '#/app/cs2/helpers/navigation.js';
import { useBracket } from '#/app/cs2/hooks/useCampaign.js';
import { resolveFocusStage } from '#/app/cs2/services/bracket/focus.js';
import { captureRedirectClick } from '#/app/cs2/telemetry.js';

export const Bracket = memo(function Bracket() {
    const t = useTranslations('cs2.bracket');
    // Null until the visitor picks a tab, so a refetch can follow the live round.
    const [pickedStage, setPickedStage] = useState<BracketStageId | null>(null);
    const { data, isLoading } = useBracket();
    const stage = pickedStage ?? (data?.live ? resolveFocusStage(data) : resolveDefaultStage());

    const handleViewGames = async () => {
        await captureRedirectClick();
        // Let the GA hit flush before the host navigation tears this iframe down.
        await delay(300);
        await openCs2Games();
    };

    return (
        <section className="border-cs2-line flex flex-col gap-6 border p-5 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)] sm:gap-8 sm:p-10">
            <div className="border-cs2-line flex items-center justify-between gap-4 border-b pb-5">
                <SectionTitle glow>{t('title')}</SectionTitle>
                <FireflyLink
                    path={CS2_CATEGORY_PATH}
                    onOpen={() => void handleViewGames()}
                    className="font-display text-cs2-muted shrink-0 text-base font-medium tracking-[0.12em] uppercase transition-colors hover:text-white sm:text-2xl"
                >
                    {t('viewGames')}
                </FireflyLink>
            </div>

            <div className="min-h-[360px]">
                {isLoading || !data ? (
                    <p className="text-cs2-muted py-24 text-center font-mono text-xs">{t('loading')}</p>
                ) : stage === 'playoffs' ? (
                    <PlayoffsView rounds={data.playoffs} />
                ) : (
                    <SwissStageView key={stage} stage={data[stage]} />
                )}
            </div>

            <div
                role="tablist"
                className="cs2-scroll-x border-cs2-line mx-auto flex max-w-full overflow-x-auto border bg-black p-1"
            >
                {BRACKET_STAGES.map((id) => (
                    <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={stage === id}
                        onClick={() => setPickedStage(id)}
                        className={cn(
                            'shrink-0 px-5 py-2 font-mono text-xs tracking-[0.05em] uppercase sm:px-10',
                            stage === id
                                ? 'bg-cs2-red font-bold text-white drop-shadow-[0_0_6px_rgba(230,16,29,0.5)]'
                                : 'text-cs2-muted hover:text-white',
                        )}
                    >
                        {t(`stages.${id}`)}
                    </button>
                ))}
            </div>
        </section>
    );
});
