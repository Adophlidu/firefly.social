'use client';

import { MenuIcon } from '@dimensiondev/icons/MenuIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { WrapTextIcon } from '@dimensiondev/icons/WrapTextIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import css from '#/ToolResultPanel.module.css';

interface ToolResultWrapModesProps {
    wrap: boolean;
    onWrapChange: (wrap: boolean) => void;
}

export const ToolResultWrapModes = memo(function ToolResultWrapModes({ wrap, onWrapChange }: ToolResultWrapModesProps) {
    const { t } = useLingui();

    return (
        <Menu>
            <MenuButton className={css.wrapMenuButton} aria-label={t`Line wrap`}>
                <MoreIcon width={14} height={14} aria-hidden />
            </MenuButton>
            <MenuItems anchor="bottom end" className={css.wrapMenu}>
                <MenuItem>
                    <button
                        type="button"
                        className={classNames(css.wrapMenuItem, wrap ? css.wrapMenuItemActive : undefined)}
                        onClick={() => onWrapChange(true)}
                    >
                        <WrapTextIcon width={14} height={14} aria-hidden />
                        <Trans>Wrap</Trans>
                    </button>
                </MenuItem>
                <MenuItem>
                    <button
                        type="button"
                        className={classNames(css.wrapMenuItem, !wrap ? css.wrapMenuItemActive : undefined)}
                        onClick={() => onWrapChange(false)}
                    >
                        <MenuIcon width={14} height={14} aria-hidden />
                        <Trans>Unwrap</Trans>
                    </button>
                </MenuItem>
            </MenuItems>
        </Menu>
    );
});
