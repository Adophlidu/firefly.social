'use client';

import { LightbulbIcon } from '@dimensiondev/icons/LightbulbIcon';
import { ShuffleIcon } from '@dimensiondev/icons/ShuffleIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useId, useRef, useState } from 'react';

import { StarterPromptIcon } from '#/components/StarterPromptIcon.js';
import { useStarterPrompts } from '#/hooks/useStarterPrompts.js';
import type { HostPageContext } from '#/lib/iframeBridge.js';
import { pickStarterPromptPage } from '#/lib/starterPrompts.js';

/** General suggestions shown under the page's questions, and on a page without an entity. */
const GENERAL_COUNT_WITH_PAGE = 2;
const GENERAL_COUNT = 4;

/** How long a pick is ignored after the rows moved under the pointer. */
const ROWS_MOVED_GUARD_MS = 400;

const headingRowClassName = 'flex h-7 items-center justify-between gap-2 ps-1';
const headingClassName = 'flex min-w-0 items-center gap-1.5 text-sm text-second';
const rowClassName =
    'flex min-h-8 w-full items-center rounded-xl border border-white/75 bg-white/[0.42] px-3 text-left text-sm text-main backdrop-blur-[6px] transition hover:bg-lightBg focus-visible:bg-lightBg active:scale-[0.99] dark:border-line dark:bg-transparent';

interface StarterPromptListProps {
    onSelect: (prompt: string) => void;
    /** The host page's entity; its questions come first, under its own heading. */
    pageContext: HostPageContext | null;
    /** A page question was picked, by its index in `pageContext.prompts`. */
    onSelectPagePrompt: (index: number) => void;
    className?: string;
}

/**
 * The mini window's starter prompts: one question per row, since the window is too narrow for
 * the full chat's carousel. The host page's questions come first; the general suggestions
 * follow a few at a time, swapped with the shuffle button rather than scrolled.
 */
export const StarterPromptList = memo(function StarterPromptList({
    onSelect,
    pageContext,
    onSelectPagePrompt,
    className,
}: StarterPromptListProps) {
    const { t } = useLingui();
    const pageHeadingId = useId();
    const generalHeadingId = useId();
    const [generalPage, setGeneralPage] = useState(0);

    // The page's questions arrive after the general list (the page is still loading, or the host
    // navigated) and push every row down. A click already on its way would land on another row,
    // and a pick is sent at once: ignore picks for a moment after the rows move.
    const movedAtRef = useRef(0);
    const pageKey = pageContext ? `${pageContext.kind}:${pageContext.prompts.length}` : null;
    const pageKeyRef = useRef(pageKey);
    if (pageKeyRef.current !== pageKey) {
        pageKeyRef.current = pageKey;
        movedAtRef.current = Date.now();
    }
    const guard = (pick: () => void) => () => {
        if (Date.now() - movedAtRef.current >= ROWS_MOVED_GUARD_MS) pick();
    };
    const prompts = useStarterPrompts();
    const generalCount = pageContext ? GENERAL_COUNT_WITH_PAGE : GENERAL_COUNT;
    const general = pickStarterPromptPage(prompts ?? [], generalPage, generalCount);

    // The page's questions do not wait for the general list.
    if (prompts === null && !pageContext) return <StarterPromptListSkeleton className={className} />;
    if (!general.length && !pageContext) return null;

    return (
        <div className={cn('flex w-full min-w-0 select-none flex-col gap-3', className)}>
            {pageContext ? (
                <section aria-labelledby={pageHeadingId} className="flex flex-col gap-1.5">
                    <div className={headingRowClassName}>
                        <h2 id={pageHeadingId} className={headingClassName}>
                            <LightbulbIcon className="size-4 shrink-0" aria-hidden />
                            <span className="truncate">{pageContext.heading}</span>
                        </h2>
                    </div>
                    {pageContext.prompts.map((prompt, index) => (
                        <button
                            key={prompt}
                            type="button"
                            className={rowClassName}
                            onClick={guard(() => onSelectPagePrompt(index))}
                        >
                            {/* A whole question, sent as soon as it is picked: wrap rather than cut it. */}
                            <span className="line-clamp-2 py-1 leading-5">{prompt}</span>
                        </button>
                    ))}
                </section>
            ) : null}
            {general.length ? (
                <section aria-labelledby={generalHeadingId} className="flex flex-col gap-1.5">
                    <div className={headingRowClassName}>
                        <h2 id={generalHeadingId} className={headingClassName}>
                            {pageContext ? null : <LightbulbIcon className="size-4 shrink-0" aria-hidden />}
                            <span className="truncate">
                                {pageContext ? <Trans>More ideas</Trans> : <Trans>See what Firefly AI can do</Trans>}
                            </span>
                        </h2>
                        {(prompts?.length ?? 0) > generalCount ? (
                            <IconButton
                                icon={ShuffleIcon}
                                label={t`Show other suggestions`}
                                size="sm"
                                shape="circle"
                                className="shrink-0 text-second hover:text-main"
                                onClick={() => setGeneralPage((page) => page + 1)}
                            />
                        ) : null}
                    </div>
                    {general.map(({ id, icon, title, prompt }) => (
                        <button
                            key={id}
                            type="button"
                            className={cn(rowClassName, 'gap-2')}
                            onClick={guard(() => onSelect(prompt))}
                        >
                            <StarterPromptIcon icon={icon} />
                            <span className="min-w-0 truncate">{title}</span>
                        </button>
                    ))}
                </section>
            ) : null}
        </div>
    );
});

const StarterPromptListSkeleton = memo(function StarterPromptListSkeleton({ className }: { className?: string }) {
    return (
        <div aria-hidden className={cn('flex w-full min-w-0 select-none flex-col gap-1.5', className)}>
            <div className="flex h-7 items-center ps-1">
                <Skeleton className="h-3.5 w-40 rounded-full" />
            </div>
            {[0, 1, 2, 3].map((index) => (
                <div key={index} className={cn(rowClassName, 'pointer-events-none gap-2')}>
                    <Skeleton className="size-4 shrink-0 rounded" />
                    <Skeleton className="h-3.5 w-3/5 rounded-full" />
                </div>
            ))}
        </div>
    );
});
