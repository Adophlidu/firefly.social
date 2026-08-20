'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { memo, useEffect, useRef, useState } from 'react';

import type { UserTurn } from '#/lib/userTurns.js';

interface MessageQuickNavProps {
    turns: readonly UserTurn[];
    activeIndex: number;
    onJump: (index: number) => void;
}

export const MessageQuickNav = memo(function MessageQuickNav({ turns, activeIndex, onJump }: MessageQuickNavProps) {
    const [expanded, setExpanded] = useState(false);
    const activeButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!expanded) return;
        activeButtonRef.current?.scrollIntoView({ block: 'nearest' });
    }, [activeIndex, expanded]);

    return (
        <nav
            tabIndex={0}
            aria-label="Jump to question"
            aria-expanded={expanded}
            className={classNames(
                'absolute right-1 top-1/2 z-10 hidden max-h-[calc(100%-2rem)] -translate-y-1/2 flex-col outline-none md:right-2 md:flex',
                {
                    'cursor-pointer': !expanded,
                    'overflow-hidden': expanded,
                },
            )}
            onMouseEnter={() => setExpanded(true)}
            onMouseLeave={() => setExpanded(false)}
            onFocus={() => setExpanded(true)}
            onBlur={(event) => {
                const next = event.relatedTarget;
                if (next instanceof Node && event.currentTarget.contains(next)) return;
                setExpanded(false);
            }}
        >
            {expanded ? (
                <div className="flex min-h-0 w-72 flex-col gap-0.5 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-primaryBottom/95 p-1.5 shadow-popover backdrop-blur-md">
                    {turns.map((turn, index) => (
                        <button
                            key={turn.id}
                            ref={index === activeIndex ? activeButtonRef : undefined}
                            type="button"
                            aria-current={index === activeIndex ? 'true' : undefined}
                            className={classNames(
                                'w-full truncate rounded-xl px-3 py-2.5 text-left text-sm leading-5 text-main',
                                {
                                    'bg-line': index === activeIndex,
                                    'hover:bg-lightBg': index !== activeIndex,
                                },
                            )}
                            onClick={() => onJump(index)}
                        >
                            {turn.text}
                        </button>
                    ))}
                </div>
            ) : (
                <div className="flex w-8 flex-col items-center gap-1.5 py-2" aria-hidden>
                    {turns.map((turn, index) => (
                        <span
                            key={turn.id}
                            className={classNames('h-0.5 w-4 rounded-full', {
                                'bg-main': index === activeIndex,
                                'bg-main/35': index !== activeIndex,
                            })}
                        />
                    ))}
                </div>
            )}
        </nav>
    );
});
