'use client';

import { getPaginationPages } from '@dimensiondev/campaign/helpers/getPaginationPages';
import { cn } from '@dimensiondev/utils/cn';
import { useTranslations } from 'next-intl';

interface PaginationProps {
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
}

const BUTTON = 'flex h-8 min-w-8 items-center justify-center border px-2 font-mono text-xs';

export function Pagination({ page, totalPages, onChange }: PaginationProps) {
    const t = useTranslations('cs2.leaderboard');
    if (totalPages <= 1) return null;

    return (
        <nav aria-label="Pagination" className="flex items-center gap-1.5">
            <button
                type="button"
                aria-label={t('previous')}
                disabled={page <= 1}
                onClick={() => onChange(page - 1)}
                className={cn(BUTTON, 'border-cs2-line bg-cs2-card text-cs2-muted disabled:opacity-40')}
            >
                {'<'}
            </button>
            {getPaginationPages(page, totalPages, 5).map((item, index) =>
                item === '...' ? (
                    <span key={`gap-${index}`} className="px-1 font-mono text-xs font-bold text-[#475569]">
                        ...
                    </span>
                ) : (
                    <button
                        key={item}
                        type="button"
                        aria-current={item === page ? 'page' : undefined}
                        onClick={() => onChange(item)}
                        className={cn(
                            BUTTON,
                            item === page
                                ? 'border-cs2-red bg-cs2-red font-bold text-white drop-shadow-[0_0_5px_#ff1f2d]'
                                : 'border-cs2-line bg-cs2-card text-cs2-muted hover:text-white',
                        )}
                    >
                        {item}
                    </button>
                ),
            )}
            <button
                type="button"
                aria-label={t('next')}
                disabled={page >= totalPages}
                onClick={() => onChange(page + 1)}
                className={cn(BUTTON, 'border-cs2-line bg-cs2-card text-cs2-muted disabled:opacity-40')}
            >
                {'>'}
            </button>
        </nav>
    );
}
