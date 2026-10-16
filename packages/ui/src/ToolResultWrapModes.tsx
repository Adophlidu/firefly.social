'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { Bars3Icon, EllipsisHorizontalIcon } from '@heroicons/react/24/outline';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import css from '#/ToolResultPanel.module.css';

interface ToolResultWrapModesProps {
    wrap: boolean;
    onWrapChange: (wrap: boolean) => void;
}

function WrapTextIcon() {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            width={14}
            height={14}
            aria-hidden
        >
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h12a3 3 0 0 1 0 6H8.25" />
            <path strokeLinecap="round" strokeLinejoin="round" d="m11.25 15.75-2.25 2.25 2.25 2.25" />
        </svg>
    );
}

export const ToolResultWrapModes = memo(function ToolResultWrapModes({ wrap, onWrapChange }: ToolResultWrapModesProps) {
    const { t } = useLingui();

    return (
        <Menu>
            <MenuButton className={css.wrapMenuButton} aria-label={t`Line wrap`}>
                <EllipsisHorizontalIcon width={14} height={14} aria-hidden />
            </MenuButton>
            <MenuItems anchor="bottom end" className={css.wrapMenu}>
                <MenuItem>
                    <button
                        type="button"
                        className={classNames(css.wrapMenuItem, wrap ? css.wrapMenuItemActive : undefined)}
                        onClick={() => onWrapChange(true)}
                    >
                        <WrapTextIcon />
                        <Trans>Wrap</Trans>
                    </button>
                </MenuItem>
                <MenuItem>
                    <button
                        type="button"
                        className={classNames(css.wrapMenuItem, !wrap ? css.wrapMenuItemActive : undefined)}
                        onClick={() => onWrapChange(false)}
                    >
                        <Bars3Icon width={14} height={14} aria-hidden />
                        <Trans>Unwrap</Trans>
                    </button>
                </MenuItem>
            </MenuItems>
        </Menu>
    );
});
