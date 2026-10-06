'use client';

import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { ChevronLeftIcon, ChevronRightIcon, LightBulbIcon, XMarkIcon } from '@heroicons/react/20/solid';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useId, useRef, useState } from 'react';

import { useStarterPrompts } from '#/hooks/useStarterPrompts.js';
import { getStarterPromptsDismissed, setStarterPromptsDismissed } from '#/lib/starterPromptsPreference.js';

const controlClassName =
    'flex size-6 items-center justify-center rounded-full text-second transition hover:bg-lightBg hover:text-main disabled:pointer-events-none disabled:opacity-30';
const cardClassName =
    'flex w-[calc((100%-8px)/1.2)] shrink-0 snap-start flex-col gap-2 rounded-2xl border border-line px-4 py-3 md:w-[calc((100%-16px)/3)]';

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
    const loading = !dismissed && prompts === null;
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

    if (loading) return <StarterPromptsSkeleton className={className} />;
    if (!visible) return null;

    return (
        <section
            aria-labelledby={headingId}
            className={classNames('group flex w-full min-w-0 select-none flex-col gap-2', className)}
        >
            <div className="flex items-center justify-between gap-2 ps-1">
                <h2 id={headingId} className="flex min-w-0 items-center gap-1.5 text-sm text-second">
                    <LightBulbIcon className="size-4 shrink-0" aria-hidden />
                    <span className="truncate">
                        <Trans>See what Firefly AI can do</Trans>
                    </span>
                </h2>
                {/* Hover-capable devices reveal the controls on hover or keyboard focus; touch keeps them visible. */}
                <div className="flex shrink-0 items-center gap-1 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0">
                    <Tooltip content={t`Previous suggestions`} placement="top">
                        <button
                            type="button"
                            aria-label={t`Previous suggestions`}
                            className={classNames(controlClassName, 'max-md:hidden')}
                            disabled={!canScrollPrev}
                            onClick={() => scrollPage(-1)}
                        >
                            <ChevronLeftIcon className="size-3.5" aria-hidden />
                        </button>
                    </Tooltip>
                    <Tooltip content={t`Next suggestions`} placement="top">
                        <button
                            type="button"
                            aria-label={t`Next suggestions`}
                            className={classNames(controlClassName, 'max-md:hidden')}
                            disabled={!canScrollNext}
                            onClick={() => scrollPage(1)}
                        >
                            <ChevronRightIcon className="size-3.5" aria-hidden />
                        </button>
                    </Tooltip>
                    <Tooltip content={t`Dismiss suggestions`} placement="top">
                        <button
                            type="button"
                            aria-label={t`Dismiss suggestions`}
                            className={controlClassName}
                            onClick={handleDismiss}
                        >
                            <XMarkIcon className="size-3.5" aria-hidden />
                        </button>
                    </Tooltip>
                </div>
            </div>
            <div
                ref={scrollerRef}
                onScroll={updateScrollState}
                className="no-scrollbar flex snap-x snap-mandatory scroll-px-1 gap-2 overflow-x-auto scroll-smooth px-1 py-0.5"
            >
                {prompts.map(({ id, title, description, prompt }) => (
                    <button
                        key={id}
                        type="button"
                        className={classNames(
                            cardClassName,
                            'text-left transition hover:bg-lightBg focus-visible:bg-lightBg active:scale-[0.98]',
                        )}
                        onClick={() => onSelect(prompt)}
                    >
                        <span className="flex flex-col gap-0.5 leading-5">
                            <span className="line-clamp-1 text-sm font-medium text-main">{title}</span>
                            <span className="line-clamp-2 text-xs leading-4 text-second">{description}</span>
                        </span>
                    </button>
                ))}
            </div>
        </section>
    );
});

const StarterPromptsSkeleton = memo(function StarterPromptsSkeleton({ className }: { className?: string }) {
    return (
        <div
            aria-hidden
            className={classNames('flex w-full min-w-0 animate-pulse select-none flex-col gap-2', className)}
        >
            <div className="flex h-6 items-center ps-1">
                <span className="h-3.5 w-40 rounded-full bg-lightBg" />
            </div>
            <div className="flex gap-2 overflow-hidden px-1 py-0.5">
                {[0, 1, 2].map((index) => (
                    <div key={index} className={cardClassName}>
                        <span className="flex flex-col gap-1.5 py-0.5">
                            <span className="h-3.5 w-3/5 rounded-full bg-lightBg" />
                            <span className="h-3 w-full rounded-full bg-lightBg" />
                            <span className="h-3 w-4/5 rounded-full bg-lightBg" />
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
});
