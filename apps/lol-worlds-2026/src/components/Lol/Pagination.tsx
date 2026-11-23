'use client';

import { getPaginationPages } from '@dimensiondev/campaign/helpers/getPaginationPages';
import { cn } from '@dimensiondev/utils/cn';
import { useState } from 'react';

interface PaginationProps {
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
}

function ArrowButton({
    direction,
    disabled,
    onClick,
    label,
}: {
    direction: 'prev' | 'next';
    disabled?: boolean;
    onClick: () => void;
    label: string;
}) {
    const path = direction === 'prev' ? 'M7.95 2.04L3.99 6L7.95 9.96' : 'M4.05 9.96L8.01 6L4.05 2.04';
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-label={label}
            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
        >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path
                    d={path}
                    stroke="rgba(226,232,240,0.6)"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        </button>
    );
}

export function Pagination({ page, totalPages, onChange }: PaginationProps) {
    const [jumpValue, setJumpValue] = useState('');

    if (totalPages <= 1) return null;

    const pages = getPaginationPages(page, totalPages);

    const tryJump = () => {
        const parsed = Number.parseInt(jumpValue, 10);
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= totalPages) {
            onChange(parsed);
        }
        setJumpValue('');
    };

    return (
        <nav aria-label="Pagination" className="mt-6 flex flex-wrap items-center justify-center gap-1">
            <ArrowButton
                direction="prev"
                disabled={page <= 1}
                onClick={() => onChange(Math.max(1, page - 1))}
                label="Previous page"
            />

            {pages.map((p, idx) =>
                p === '...' ? (
                    <span
                        key={`ellipsis-${idx}`}
                        className="flex h-6 items-center justify-center px-1 text-[13px] font-medium text-[#8b8fa8]"
                    >
                        …
                    </span>
                ) : (
                    <button
                        key={p}
                        type="button"
                        onClick={() => onChange(p)}
                        aria-current={p === page ? 'page' : undefined}
                        className={cn(
                            'flex h-6 min-w-[24px] cursor-pointer items-center justify-center rounded px-1 text-[13px] font-medium transition-colors',
                            p === page
                                ? 'bg-[#2547ff] text-[#d9dcff]'
                                : 'text-[#8b8fa8] hover:bg-white/10 hover:text-[#dee1fa]',
                        )}
                    >
                        {p}
                    </button>
                ),
            )}

            <input
                type="text"
                inputMode="numeric"
                value={jumpValue}
                onChange={(e) => setJumpValue(e.target.value.replace(/[^0-9]/g, ''))}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') tryJump();
                }}
                onBlur={tryJump}
                placeholder="1"
                aria-label="Go to page"
                className="font-space-grotesk ml-2 h-6 w-10 rounded border border-[#303447] bg-[#171b2c] text-center text-[13px] font-medium text-[#dee1fa] outline-none focus:border-[#00dbe9]"
            />

            <ArrowButton
                direction="next"
                disabled={page >= totalPages}
                onClick={() => onChange(Math.min(totalPages, page + 1))}
                label="Next page"
            />
        </nav>
    );
}
