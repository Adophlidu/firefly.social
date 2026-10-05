'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { ChevronLeftIcon, ChevronRightIcon, XMarkIcon } from '@heroicons/react/20/solid';
import { LightBulbIcon } from '@heroicons/react/24/outline';
import {
    ChartBarIcon,
    ChatBubbleLeftRightIcon,
    CodeBracketSquareIcon,
    MagnifyingGlassCircleIcon,
    NewspaperIcon,
    PresentationChartLineIcon,
    SparklesIcon,
    TrophyIcon,
    WalletIcon,
} from '@heroicons/react/24/solid';
import { Trans, useLingui } from '@lingui/react/macro';
import { type ComponentType, memo, type SVGProps, useCallback, useEffect, useId, useRef, useState } from 'react';

import { useStarterPrompts } from '#/hooks/useStarterPrompts.js';
import { getStarterPromptsDismissed, setStarterPromptsDismissed } from '#/lib/starterPromptsPreference.js';

interface StarterPromptIcon {
    Icon: ComponentType<SVGProps<SVGSVGElement>>;
    className: string;
}

const ICONS: Record<string, StarterPromptIcon> = {
    market: { Icon: ChartBarIcon, className: 'text-snap-blue' },
    token: { Icon: MagnifyingGlassCircleIcon, className: 'text-snap-purple' },
    wallet: { Icon: WalletIcon, className: 'text-snap-green' },
    prediction: { Icon: PresentationChartLineIcon, className: 'text-snap-amber' },
    trader: { Icon: TrophyIcon, className: 'text-snap-red' },
    social: { Icon: ChatBubbleLeftRightIcon, className: 'text-farcasterPrimary' },
    news: { Icon: NewspaperIcon, className: 'text-snap-teal' },
    build: { Icon: CodeBracketSquareIcon, className: 'text-snap-pink' },
};
const FALLBACK_ICON: StarterPromptIcon = { Icon: SparklesIcon, className: 'text-snap-amber' };

interface StarterPromptsProps {
    onSelect: (prompt: string) => void;
    className?: string;
}

/** Blank-chat carousel of Web3 tasks Firefly AI can run, each sent as a ready-made prompt. */
export const StarterPrompts = memo(function StarterPrompts({ onSelect, className }: StarterPromptsProps) {
    const { t } = useLingui();
    const headingId = useId();
    const scrollerRef = useRef<HTMLDivElement>(null);
    // Dismissed until mounted: the flag lives in localStorage, which SSR cannot read.
    const [dismissed, setDismissed] = useState(true);
    const [canScrollPrev, setCanScrollPrev] = useState(false);
    const [canScrollNext, setCanScrollNext] = useState(false);
    const prompts = useStarterPrompts(!dismissed);
    const visible = !dismissed && !!prompts?.length;

    const updateScrollState = useCallback(() => {
        const element = scrollerRef.current;
        if (!element) return;
        setCanScrollPrev(element.scrollLeft > 1);
        setCanScrollNext(element.scrollLeft + element.clientWidth < element.scrollWidth - 1);
    }, []);

    useEffect(() => {
        setDismissed(getStarterPromptsDismissed());
    }, []);

    useEffect(() => {
        const element = scrollerRef.current;
        if (!visible || !element) return;
        updateScrollState();
        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(updateScrollState);
        observer.observe(element);
        return () => observer.disconnect();
    }, [prompts, updateScrollState, visible]);

    const scrollPage = (direction: -1 | 1) => {
        const element = scrollerRef.current;
        if (!element) return;
        element.scrollBy({ left: direction * element.clientWidth, behavior: 'smooth' });
    };

    const handleDismiss = () => {
        setStarterPromptsDismissed();
        setDismissed(true);
    };

    if (!visible) return null;

    const controlClassName =
        'flex size-8 items-center justify-center rounded-full text-second transition hover:bg-lightBg hover:text-main disabled:pointer-events-none disabled:opacity-40';

    return (
        <section
            aria-labelledby={headingId}
            className={classNames('flex w-full min-w-0 select-none flex-col', className)}
        >
            <div className="flex min-h-10 items-center justify-between gap-2 ps-1">
                <div className="flex min-w-0 items-center gap-2">
                    <LightBulbIcon className="size-5 shrink-0 text-snap-amber" aria-hidden />
                    <h2 id={headingId} className="truncate text-sm font-medium text-main">
                        <Trans>See what Firefly AI can do</Trans>
                    </h2>
                </div>
                <div className="flex shrink-0 items-center">
                    <button
                        type="button"
                        aria-label={t`Previous suggestions`}
                        className={controlClassName}
                        disabled={!canScrollPrev}
                        onClick={() => scrollPage(-1)}
                    >
                        <ChevronLeftIcon className="size-4" aria-hidden />
                    </button>
                    <button
                        type="button"
                        aria-label={t`Next suggestions`}
                        className={controlClassName}
                        disabled={!canScrollNext}
                        onClick={() => scrollPage(1)}
                    >
                        <ChevronRightIcon className="size-4" aria-hidden />
                    </button>
                    <button
                        type="button"
                        aria-label={t`Dismiss suggestions`}
                        className={controlClassName}
                        onClick={handleDismiss}
                    >
                        <XMarkIcon className="size-4" aria-hidden />
                    </button>
                </div>
            </div>
            <div
                ref={scrollerRef}
                onScroll={updateScrollState}
                className="no-scrollbar -m-1 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth p-1"
            >
                {prompts.map(({ id, icon, title, description, prompt }) => {
                    const { Icon, className: iconClassName } = ICONS[icon] ?? FALLBACK_ICON;
                    return (
                        <article
                            key={id}
                            className="flex w-[calc((100%-12px)/1.15)] shrink-0 snap-start flex-col gap-3 rounded-2xl border border-line bg-primaryBottom p-4 md:w-[calc((100%-24px)/3)]"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <Icon className={classNames('size-6 shrink-0', iconClassName)} aria-hidden />
                                <button
                                    type="button"
                                    className="h-7 shrink-0 rounded-full border border-line px-3 text-sm font-medium text-main transition hover:bg-lightBg active:opacity-80"
                                    onClick={() => onSelect(prompt)}
                                >
                                    <Trans>Try</Trans>
                                </button>
                            </div>
                            <div className="flex flex-col gap-1 text-sm leading-5">
                                <h3 className="line-clamp-2 text-main">{title}</h3>
                                <p className="line-clamp-2 text-second">{description}</p>
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
});
