'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { Bars3Icon } from '@heroicons/react/24/outline';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import css from '#/BashToolResult.module.css';
import { Tooltip } from '#/Tooltip.js';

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
        <div className={css.wrapModes} role="group" aria-label={t`Line wrap`}>
            <Tooltip content={t`Wrap`} placement="top">
                <button
                    type="button"
                    className={classNames(css.wrapMode, { [css.wrapModeActive]: wrap })}
                    aria-label={t`Wrap`}
                    aria-pressed={wrap}
                    onClick={() => onWrapChange(true)}
                >
                    <WrapTextIcon />
                </button>
            </Tooltip>
            <Tooltip content={t`Unwrap`} placement="top">
                <button
                    type="button"
                    className={classNames(css.wrapMode, { [css.wrapModeActive]: !wrap })}
                    aria-label={t`Unwrap`}
                    aria-pressed={!wrap}
                    onClick={() => onWrapChange(false)}
                >
                    <Bars3Icon width={14} height={14} aria-hidden />
                </button>
            </Tooltip>
        </div>
    );
});
