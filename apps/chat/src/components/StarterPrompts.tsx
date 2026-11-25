'use client';

import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { LightbulbIcon } from '@dimensiondev/icons/LightbulbIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useId, useRef, useState } from 'react';

import { StarterPromptIcon } from '#/components/StarterPromptIcon.js';
import { useStarterPrompts } from '#/hooks/useStarterPrompts.js';

const controlClassName = 'text-second hover:text-main disabled:pointer-events-none disabled:opacity-30 max-md:hidden';
const cardClassName =
    'flex w-[calc((100%-8px)/1.2)] shrink-0 snap-start flex-col gap-2 rounded-2xl border border-white/75 bg-white/[0.42] px-4 py-3 backdrop-blur-[6px] dark:border-line dark:bg-transparent md:w-[calc((100%-16px)/3)]';

interface StarterPromptsProps {
    onSelect: (prompt: string) => void;
    className?: string;
}

/** Blank-chat carousel of Web3 tasks Firefly AI can run, each sent as a ready-made prompt. */
export const StarterPrompts = memo(function StarterPrompts({ onSelect, className }: StarterPromptsProps) {
    const { t } = useLingui();
    const headingId = useId();
    const scrollerRef = useRef<HTMLDivElement>(null);
    const [canScrollPrev, setCanScrollPrev] = useState(false);
    const [canScrollNext, setCanScrollNext] = useState(false);
    const prompts = useStarterPrompts();
    const visible = !!prompts?.length;

    const updateScrollState = useCallback(() => {
        const element = scrollerRef.current;
        if (!element) return;
        setCanScrollPrev(element.scrollLeft > 1);
        setCanScrollNext(element.scrollLeft + element.clientWidth < element.scrollWidth - 1);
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

    if (prompts === null) return <StarterPromptsSkeleton className={className} />;
    if (!visible) return null;

    return (
        <section
            aria-labelledby={headingId}
            className={cn('group flex w-full min-w-0 select-none flex-col gap-2', className)}
        >
            <div className="flex h-7 items-center justify-between gap-2 ps-1">
                <h2 id={headingId} className="flex min-w-0 items-center gap-1.5 text-sm text-second">
                    <LightbulbIcon className="size-4 shrink-0" aria-hidden />
                    <span className="truncate">
                        <Trans>See what Firefly AI can do</Trans>
                    </span>
                </h2>
                {/* Hover-capable devices reveal the controls on hover or keyboard focus; touch keeps them visible. */}
                <div className="flex shrink-0 items-center gap-1 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0">
                    <IconButton
                        icon={ChevronLeftIcon}
                        label={t`Previous suggestions`}
                        size="sm"
                        shape="circle"
                        iconProps={{ variant: 'filled' }}
                        className={controlClassName}
                        disabled={!canScrollPrev}
                        onClick={() => scrollPage(-1)}
                    />
                    <IconButton
                        icon={ChevronRightIcon}
                        label={t`Next suggestions`}
                        size="sm"
                        shape="circle"
                        iconProps={{ variant: 'filled' }}
                        className={controlClassName}
                        disabled={!canScrollNext}
                        onClick={() => scrollPage(1)}
                    />
                </div>
            </div>
            <div
                ref={scrollerRef}
                onScroll={updateScrollState}
                className="no-scrollbar flex snap-x snap-mandatory scroll-px-1 gap-2 overflow-x-auto scroll-smooth px-1 py-0.5"
            >
                {prompts.map(({ id, icon, title, description, prompt }) => (
                    <button
                        key={id}
                        type="button"
                        className={cn(
                            cardClassName,
                            'text-left transition hover:bg-lightBg focus-visible:bg-lightBg active:scale-[0.98]',
                        )}
                        onClick={() => onSelect(prompt)}
                    >
                        <span className="flex flex-col gap-0.5 leading-5">
                            <span className="flex h-5 min-w-0 items-center gap-1.5">
                                <StarterPromptIcon icon={icon} />
                                <span className="line-clamp-1 min-w-0 text-sm font-medium text-main">{title}</span>
                            </span>
                            {/* Reserve two lines so every card matches the skeleton height. */}
                            <span className="line-clamp-2 min-h-8 text-xs leading-4 text-second">{description}</span>
                        </span>
                    </button>
                ))}
            </div>
        </section>
    );
});

const StarterPromptsSkeleton = memo(function StarterPromptsSkeleton({ className }: { className?: string }) {
    return (
        <div aria-hidden className={cn('flex w-full min-w-0 select-none flex-col gap-2', className)}>
            <div className="flex h-7 items-center ps-1">
                <Skeleton className="h-3.5 w-40 rounded-full" />
            </div>
            <div className="flex gap-2 overflow-hidden px-1 py-0.5">
                {[0, 1, 2].map((index) => (
                    <div key={index} className={cardClassName}>
                        {/* Mirrors the loaded card: a 20px title line, 2px gap, two 16px description lines. */}
                        <div className="flex flex-col gap-0.5">
                            <div className="flex h-5 items-center gap-1.5">
                                <Skeleton className="size-4 shrink-0 rounded" />
                                <Skeleton className="h-3.5 w-3/5 min-w-0 rounded-full" />
                            </div>
                            <div className="flex h-8 flex-col justify-around">
                                <Skeleton className="h-3 w-full rounded-full" />
                                <Skeleton className="h-3 w-4/5 rounded-full" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
});
