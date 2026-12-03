'use client';

import { ColorInitial } from '@dimensiondev/ui/ColorInitial';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import type { SportTeam } from '#/types/prediction.js';

interface SportTeamDisplayProps {
    homeTeam: SportTeam;
    awayTeam: SportTeam;
    className?: string;
}

function TeamLogo({ team, size = 32 }: { team: SportTeam; size?: number }) {
    return (
        <ColorInitial
            color={team.color}
            label={team.name || team.abbreviation || '?'}
            logo={team.logo}
            fallbackColor="#f0f0f0"
            logoScale={0.6}
            tintLogoBackground
            className="shrink-0 rounded-full text-xs font-bold"
            style={{ width: size, height: size }}
        />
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
