'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { useLingui } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

import { getQuickNavTickCount, resolveQuickNavTickIndex, type UserTurn } from '#/lib/userTurns.js';

interface MessageQuickNavProps {
    turns: readonly UserTurn[];
    activeIndex: number;
    onJump: (index: number) => void;
}

export const MessageQuickNav = memo(function MessageQuickNav({ turns, activeIndex, onJump }: MessageQuickNavProps) {
    const { t } = useLingui();
    const [expanded, setExpanded] = useState(false);
    const activeButtonRef = useRef<HTMLButtonElement>(null);
    const tickCount = getQuickNavTickCount(turns.length);
    const activeTickIndex = resolveQuickNavTickIndex(activeIndex, turns.length);

    useEffect(() => {
        if (!expanded) return;
        activeButtonRef.current?.scrollIntoView({ block: 'nearest' });
    }, [activeIndex, expanded]);

    return (
        <nav
            tabIndex={0}
            aria-label={t`Jump to question`}
            aria-expanded={expanded}
            className={classNames(
                'absolute right-1 top-1/2 z-10 hidden max-h-[calc(100%-2rem)] -translate-y-1/2 flex-col outline-none md:right-2 md:flex',
                {
                    'cursor-pointer': !expanded,
                    'w-72 gap-0.5 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-primaryBottom/95 p-1.5 shadow-popover backdrop-blur-md':
                        expanded,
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
                turns.map((turn, index) => (
                    <button
                        key={turn.id}
                        ref={index === activeIndex ? activeButtonRef : undefined}
                        type="button"
                        aria-current={index === activeIndex ? 'true' : undefined}
                        className={classNames(
                            'w-full shrink-0 truncate rounded-xl px-3 py-2.5 text-left text-sm leading-5 text-main',
                            {
                                'bg-line': index === activeIndex,
                                'hover:bg-lightBg': index !== activeIndex,
                            },
                        )}
                        onClick={() => onJump(index)}
                    >
                        {turn.text}
                    </button>
                ))
            ) : (
                <div className="flex w-8 flex-col items-center gap-1.5 py-2" aria-hidden>
                    {Array.from({ length: tickCount }, (_, index) => (
                        <span
                            key={index}
                            className={classNames('h-0.5 w-4 shrink-0 rounded-full', {
                                'bg-main': index === activeTickIndex,
                                'bg-main/35': index !== activeTickIndex,
                            })}
                        />
                    ))}
                </div>
            )}
        </nav>
    );
});
