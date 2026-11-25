'use client';

import { hexToRGBA } from '@dimensiondev/utils/hexToRGBA';
import { t } from '@lingui/core/macro';
import { memo } from 'react';

import { abbreviateOutcomeLabel } from '#/helpers/prediction/sportScoreUtils.js';
import type { BetsActivity, SportActivityTeam } from '#/providers/types/Firefly.js';

const HOME_FALLBACK_COLOR = '#3DC233';
const AWAY_FALLBACK_COLOR = '#FF3545';
const DRAW_YES_COLOR = '#48ad3c';
const DRAW_NO_COLOR = '#ff564d';

function resolveBetTeam(activity: BetsActivity): { label: string; color: string } | null {
    const sport = activity.sportData;
    const outcomeIndex = activity.outcomeIndex ?? 0;

    // Detect Draw market via the matched moneyline market's groupTypeFF (0=home, 1=draw, 2=away).
    const matchedMarket = activity.gameData?.markets?.find((m) => m.conditionId === activity.conditionId);
    if (matchedMarket?.groupTypeFF === 1) {
        const isYes = outcomeIndex === 0;
        return {
            label: isYes ? t`Draw` : t`No Draw`,
            color: isYes ? DRAW_YES_COLOR : DRAW_NO_COLOR,
        };
    }

    // Resolve which team array to use — same priority as SportTimelineActivityCard
    const teams: SportActivityTeam[] =
        sport?.isDraw && sport.drawTeams?.length === 2
            ? sport.drawTeams
            : sport?.marketTeams?.length === 2
              ? sport.marketTeams
              : sport?.drawTeams?.length === 2
                ? sport.drawTeams
                : [];

    const conditionOutcomes = activity.conditionOutcomes ?? [];

    if (teams.length === 2) {
        // outcomeIndex is Yes/No within this market, not home/away — use groupTypeFF (0=home, 2=away).
        const groupType = matchedMarket?.groupTypeFF;
        const isHome = groupType === 2 ? false : groupType === 0 ? true : outcomeIndex === 0;
        const team = isHome ? teams[0] : teams[1];
        const fallbackColor = isHome ? HOME_FALLBACK_COLOR : AWAY_FALLBACK_COLOR;

        return {
            label:
                team?.abbreviation?.trim() || team?.name?.trim() || conditionOutcomes[outcomeIndex] || activity.outcome,
            color: team?.color || fallbackColor,
        };
    }

    // Fallback: use condition outcome or activity outcome text
    const fallbackLabel = conditionOutcomes[outcomeIndex] || activity.outcome;
    if (!fallbackLabel) return null;

    return {
        label: fallbackLabel,
        color: outcomeIndex === 0 ? HOME_FALLBACK_COLOR : AWAY_FALLBACK_COLOR,
    };
}

interface SportOutcomePillProps {
    activity: BetsActivity;
}

/** The team (or Draw) a sport bet backed, as a pill in the team's color. */
export const SportOutcomePill = memo<SportOutcomePillProps>(function SportOutcomePill({ activity }) {
    const resolved = resolveBetTeam(activity);
    if (!resolved) return null;

    return (
        <span
            className="inline-flex h-6 items-center rounded-lg px-2 align-middle text-sm font-medium uppercase"
            style={{
                backgroundColor: hexToRGBA(resolved.color, 0.12),
                color: resolved.color,
            }}
        >
            {abbreviateOutcomeLabel(resolved.label)}
        </span>
    );
});
