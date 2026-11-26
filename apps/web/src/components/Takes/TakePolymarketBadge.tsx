'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MenuListItem } from '@dimensiondev/ui/MenuListItem';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { MenuButton, MenuItem } from '@headlessui/react';
import { useLingui } from '@lingui/react/macro';
import { memo, useContext } from 'react';

import { Image } from '#/components/Image.js';
import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { TakePositionPill } from '#/components/Takes/TakePositionPill.js';
import { resolvePositionMarketContext } from '#/helpers/prediction/lpt1PositionDisplay.js';
import { resolveOutcomeTeam } from '#/helpers/prediction/sportScoreUtils.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { formatTakeBadgeUsd, type TakePolymarketPosition } from '#/helpers/takes/takeBadges.js';

/** Same fallback shades as the snapshot `TakePolymarketSnapshotPill`: first outcome green, second magenta. */
const FIRST_OUTCOME_COLOR = '#3dc233';
const SECOND_OUTCOME_COLOR = '#d23d7b';

function positionLabel(position: TakePolymarketPosition) {
    return `${position.outcome} - ${formatTakeBadgeUsd(position.currentValue)}`;
}

/**
 * The live Polymarket badge: the author's largest position in the event as
 * `{Outcome} - ${value}`, in the team's colour with its logo when the outcome is
 * a team. With several positions a ▾ opens a list of all of them (Figma
 * `89537:150612`). Market titles and teams come from the event page's
 * PredictionContext when there is one.
 */
export const TakePolymarketBadge = memo(function TakePolymarketBadge({
    positions,
    className,
}: {
    positions: TakePolymarketPosition[];
    className?: string;
}) {
    const { t } = useLingui();
    const { event } = useContext(PredictionContext);
    const top = positions[0];
    if (!top) return null;

    const team = resolveOutcomeTeam(top.outcome, event?.sportData?.homeTeam, event?.sportData?.awayTeam);
    const color = team?.color ?? (top.outcomeIndex === 0 ? FIRST_OUTCOME_COLOR : SECOND_OUTCOME_COLOR);
    const style = { color, backgroundColor: `${color}1f` };
    const icon = team?.logo ? (
        <Image
            src={team.logo}
            alt=""
            width={20}
            height={20}
            className="size-5 shrink-0 rounded object-contain"
            fallback="square"
        />
    ) : null;

    if (positions.length === 1) {
        return (
            <TakePositionPill style={style} icon={icon} className={className}>
                {positionLabel(top)}
            </TakePositionPill>
        );
    }

    return (
        <MoreActionMenu
            menuAs="span"
            className={className}
            menuButton={
                <MenuButton
                    as="button"
                    type="button"
                    aria-label={t`All positions`}
                    className="flex shrink-0"
                    onClick={stopPropagation}
                >
                    <TakePositionPill
                        style={style}
                        icon={icon}
                        trailing={<ChevronDownIcon className="size-3 shrink-0" />}
                    >
                        {positionLabel(top)}
                    </TakePositionPill>
                </MenuButton>
            }
        >
            <MenuGroup dense anchor="bottom start" className="mt-1 min-w-56">
                {positions.map((position) => {
                    const { marketTitle } = resolvePositionMarketContext(
                        {
                            conditionId: position.conditionId,
                            outcome: position.outcome,
                            outcomeIndex: position.outcomeIndex,
                            shares: 0,
                            price: 0,
                        },
                        event?.markets,
                    );
                    return (
                        <MenuItem key={`${position.conditionId}:${position.outcomeIndex}`}>
                            <MenuListItem
                                title={<span className="block max-w-64 truncate">{marketTitle || position.title}</span>}
                                trailing={
                                    <span className="shrink-0 text-sm font-medium text-main">
                                        {positionLabel(position)}
                                    </span>
                                }
                            />
                        </MenuItem>
                    );
                })}
            </MenuGroup>
        </MoreActionMenu>
    );
});
