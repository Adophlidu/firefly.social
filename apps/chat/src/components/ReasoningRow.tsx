'use client';

import { useThrottledCallback } from '@dimensiondev/hooks/useThrottledCallback';
import { classNames } from '@dimensiondev/utils/classNames';
import { ChevronDownIcon, LightBulbIcon } from '@heroicons/react/24/outline';
import { memo, useEffect, useRef, useState } from 'react';

interface ReasoningRowProps {
    text: string;
    running: boolean;
}

function firstLine(text: string): string {
    const newline = text.indexOf('\n');
    return newline === -1 ? text : text.slice(0, newline);
}

/** Last visible line — while streaming, the summary tracks the newest thought rather than the first. */
function latestLine(text: string): string {
    const visible = text.trimEnd();
    const newline = visible.lastIndexOf('\n');
    return newline === -1 ? visible : visible.slice(newline + 1);
}

/**
 * Assistant reasoning disclosure, matching eve's own reference chat UI
 * (deepseek-harness's ReasoningRow): a one-line "Thinking" row whose summary
 * follows the live tail of the stream (auto-scrolled to the newest text)
 * rather than staying pinned to the first line, so watching it feels like
 * watching the model think in real time.
 */
export const ReasoningRow = memo(function ReasoningRow({ text, running }: ReasoningRowProps) {
    const [expanded, setExpanded] = useState(false);
    const summaryRef = useRef<HTMLSpanElement>(null);
    const summary = running ? latestLine(text) : firstLine(text);
    const syncSummaryScroll = useThrottledCallback(() => {
        const element = summaryRef.current;
        if (!element) return;
        element.scrollLeft = running ? element.scrollWidth - element.clientWidth : 0;
    });

    useEffect(() => {
        syncSummaryScroll();
        return () => syncSummaryScroll.cancel();
    }, [running, summary, syncSummaryScroll]);

    if (!text) return null;

    return (
        <div className="flex flex-col">
            <button
                type="button"
                className="group flex h-6 w-full items-center text-left"
                onClick={() => setExpanded((current) => !current)}
            >
                <span className="relative flex size-3.5 shrink-0 items-center justify-center" aria-hidden>
                    <LightBulbIcon
                        width={14}
                        height={14}
                        className={classNames(
                            'text-second transition-opacity',
                            expanded ? 'opacity-0' : 'opacity-100 group-hover:opacity-0',
                        )}
                    />
                    <ChevronDownIcon
                        width={14}
                        height={14}
                        className={classNames(
                            'absolute inset-0 m-auto text-second transition-opacity',
                            expanded ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
                        )}
                    />
                </span>
                <span className="ml-1.5 shrink-0 text-sm text-second">{running ? 'Thinking…' : 'Thought'}</span>
                <span className="mx-2 size-0.5 shrink-0 rounded-full bg-second" aria-hidden />
                <span
                    ref={summaryRef}
                    className="min-w-0 flex-1 overflow-hidden truncate whitespace-nowrap text-sm text-second"
                >
                    {summary}
                </span>
            </button>
            {expanded ? (
                <div className="ml-[21px] mt-1 whitespace-pre-wrap rounded-xl border border-line bg-lightBg px-3 py-2.5 text-xs leading-5 text-second">
                    {text}
                </div>
            ) : null}
        </div>
    );
});
