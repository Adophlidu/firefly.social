'use client';

import { PredictionsIcon } from '@dimensiondev/icons/PredictionsIcon';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { Link } from '#/components/Link.js';
import { MenuIcon } from '#/components/SideBar/MenuIcon.js';
import { usePredictionsEntryHref } from '#/hooks/usePredictionsEntryHref.js';

interface PredictionMenuProps {
    isSelected: boolean;
    collapsed: boolean;
    size?: number;
}

export const PredictionMenu = memo<PredictionMenuProps>(function PredictionMenu({ isSelected, collapsed, size = 20 }) {
    const href = usePredictionsEntryHref();

    return (
        <BaseMenuItem
            href={href}
            isSelected={isSelected}
            collapsed={collapsed}
            menuName={<Trans>Predictions</Trans>}
            icon={<MenuIcon name="predictions" SelectedIcon={PredictionsIcon} isSelected={isSelected} size={size} />}
            LinkComponent={Link}
        />
    );
});
