'use client';

import RenaissLogoImage from '@dimensiondev/assets/cards-menu.png';
import { RENAISS_FAIR_VERIFY_URL } from '@dimensiondev/renaiss/constants';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';
import urlcat from 'urlcat';

import { Link } from '#/components/Link.js';
import { Image } from '#/esm/Image.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';

interface ProvablyFairRowProps {
    onChainPackId: string | null | undefined;
    className?: string;
}

/** The coloured Renaiss mark before the title: 13×20 in the design, cropped from the square sidebar logo. */
function RenaissLogo() {
    return (
        <span className="relative h-5 w-[13px] shrink-0 overflow-hidden" aria-hidden>
            <Image
                src={RenaissLogoImage}
                width={20}
                height={20}
                alt=""
                className="absolute left-1/2 top-0 size-5 max-w-none -translate-x-1/2"
            />
        </span>
    );
}

export const ProvablyFairRow = memo(function ProvablyFairRow({ onChainPackId, className }: ProvablyFairRowProps) {
    return (
        <div className={cn('flex items-center justify-between gap-3', className)}>
            {onChainPackId ? (
                <Link
                    href={urlcat(RENAISS_FAIR_VERIFY_URL, { machine: onChainPackId })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-w-0 items-center gap-1 text-base font-semibold leading-6 text-main hover:underline"
                >
                    <RenaissLogo />
                    <span className="min-w-0">
                        <Trans>Provably fair odds, verified by Renaiss Fair</Trans>
                    </span>
                    <svg width={16} height={16} viewBox="0 0 16 16" fill="none" aria-hidden className="shrink-0">
                        <path
                            d="M5 11l6-6M6 5h5v5"
                            stroke="currentColor"
                            strokeWidth={1.4}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                </Link>
            ) : (
                <span className="flex min-w-0 items-center gap-1 text-base font-semibold leading-6 text-main">
                    <RenaissLogo />
                    <span className="min-w-0">
                        <Trans>Provably fair odds, verified by Renaiss Fair</Trans>
                    </span>
                </span>
            )}
            <Link
                href={RouteResolver.cards()}
                className="flex shrink-0 items-center gap-1 rounded-full bg-black/[.04] px-2.5 py-1 text-xs font-medium leading-4 text-main ring-1 ring-black/25 hover:bg-bg dark:bg-white/[.04] dark:ring-white/25"
            >
                <svg width={14} height={14} viewBox="0 0 14 14" fill="none" aria-hidden>
                    <rect x={1.5} y={1.5} width={4.5} height={4.5} rx={1} stroke="currentColor" strokeWidth={1.2} />
                    <rect x={8} y={1.5} width={4.5} height={4.5} rx={1} stroke="currentColor" strokeWidth={1.2} />
                    <rect x={1.5} y={8} width={4.5} height={4.5} rx={1} stroke="currentColor" strokeWidth={1.2} />
                    <rect x={8} y={8} width={4.5} height={4.5} rx={1} stroke="currentColor" strokeWidth={1.2} />
                </svg>
                <Trans>All Gacha</Trans>
            </Link>
        </div>
    );
});
