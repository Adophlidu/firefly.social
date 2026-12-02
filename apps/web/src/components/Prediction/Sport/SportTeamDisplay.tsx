'use client';

import { cn } from '@dimensiondev/utils/cn';
import { getReadableTextColor } from '@dimensiondev/utils/getReadableTextColor';
import { memo } from 'react';

import { Image } from '#/esm/Image.js';
import type { SportTeam } from '#/types/prediction.js';

interface SportTeamDisplayProps {
    homeTeam: SportTeam;
    awayTeam: SportTeam;
    className?: string;
}

function isValidHexColor(color: string | undefined): color is string {
    if (!color) return false;
    const hex = color.trim();
    return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(hex);
}

function TeamLogo({ team, size = 32 }: { team: SportTeam; size?: number }) {
    const validColor = isValidHexColor(team.color) ? team.color : '#f0f0f0';
    const bgColor = team.color ? `${validColor}15` : '#f0f0f0';
    const textColor = getReadableTextColor(validColor);

    return (
        <div
            className="flex shrink-0 items-center justify-center rounded-full"
            style={{
                width: size,
                height: size,
                backgroundColor: bgColor,
            }}
        >
            {team.logo ? (
                <Image
                    unoptimized
                    src={team.logo}
                    alt={team.name || team.abbreviation || ''}
                    width={size * 0.6}
                    height={size * 0.6}
                />
            ) : (
                <div
                    className="flex size-full items-center justify-center rounded-full"
                    style={{ backgroundColor: validColor }}
                >
                    <span className="text-xs font-bold" style={{ color: textColor }} aria-hidden="true">
                        {(team.name || team.abbreviation || '?')[0]}
                    </span>
                </div>
            )}
        </div>
    );
}

export const SportTeamDisplay = memo(function SportTeamDisplay({
    homeTeam,
    awayTeam,
    className,
}: SportTeamDisplayProps) {
    return (
        <div className={cn('flex items-center justify-between gap-3', className)}>
            <div className="flex min-w-0 flex-1 items-center gap-2">
                <TeamLogo team={homeTeam} />
                <div className="min-w-0">
                    <p className="truncate text-sm font-semibold leading-5 text-lightMain">
                        {homeTeam.name || homeTeam.abbreviation || 'Home'}
                    </p>
                    {homeTeam.record ? <p className="text-xs leading-4 text-second">{homeTeam.record}</p> : null}
                </div>
            </div>
            <span className="text-xs font-medium text-third">vs</span>
            <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
                <div className="min-w-0 text-right">
                    <p className="truncate text-sm font-semibold leading-5 text-lightMain">
                        {awayTeam.name || awayTeam.abbreviation || 'Away'}
                    </p>
                    {awayTeam.record ? <p className="text-xs leading-4 text-second">{awayTeam.record}</p> : null}
                </div>
                <TeamLogo team={awayTeam} />
            </div>
        </div>
    );
});
