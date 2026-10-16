'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { ExclamationCircleIcon } from '@heroicons/react/24/outline';
import { memo } from 'react';

import { ToolResultPanel, ToolResultPanelBody } from '#/ToolResultPanel.js';
import css from '#/ToolResultPanel.module.css';

interface ToolErrorResultProps {
    /** Tool title, used when there is no invocation phrase. */
    title: string;
    /** One-line call summary (URL, path, query) shown in the panel toolbar. */
    invocation: string | null;
    /** Full error or denial copy. */
    detail: string;
    denied?: boolean;
}

function renderLines(text: string, className: string) {
    return text.split('\n').map((line, index) => (
        <span key={index} className={className}>
            <span className={css.gutter} aria-hidden>
                {' '}
            </span>
            <code className={css.lineCode}>{line}</code>
        </span>
    ));
}

/**
 * Result panel for a failed or denied tool call that has no specialized body
 * (bash keeps using BashToolResult). The parent row stays the collapsed
 * summary; this is the inspectable input + full error.
 */
export const ToolErrorResult = memo(function ToolErrorResult({
    title,
    invocation,
    detail,
    denied = false,
}: ToolErrorResultProps) {
    const lineClass = denied ? css.line : classNames(css.line, css.lineStderr);

    return (
        <ToolResultPanel
            compact
            icon={<ExclamationCircleIcon width={14} height={14} aria-hidden />}
            title={invocation ?? title}
        >
            {(wrap) => <ToolResultPanelBody wrap={wrap}>{renderLines(detail, lineClass)}</ToolResultPanelBody>}
        </ToolResultPanel>
    );
});
