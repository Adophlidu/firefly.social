'use client';

import '#/Highlight.css';

import { classNames } from '@dimensiondev/utils/classNames';
import { CommandLineIcon } from '@heroicons/react/24/outline';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useMemo } from 'react';

import { highlightCommandTree, type HighlightNode } from '#/highlightCommand.js';
import type { BashResultView } from '#/parseBashResult.js';
import { ToolResultPanel, ToolResultPanelBody } from '#/ToolResultPanel.js';
import css from '#/ToolResultPanel.module.css';

interface BashToolResultProps {
    view: BashResultView;
    /** Pulse the header title while the call is still in flight. */
    running?: boolean;
    /** Override collapse. Failed calls always start as a one-line toolbar. */
    canCollapse?: boolean;
    /** Failed tool rows paint the reason in the error color. */
    reasonTone?: 'danger';
}

function isSingleLineCommand(command: string): boolean {
    return !command.trimEnd().includes('\n');
}

function renderHighlightNodes(nodes: readonly HighlightNode[]): ReactNode {
    return nodes.map((node, index) => {
        if (node.type === 'text') return node.value;
        return (
            <span key={index} className={node.className}>
                {renderHighlightNodes(node.children)}
            </span>
        );
    });
}

function renderPlainLines(text: string, keyPrefix: string, className: string): ReactNode {
    return text.split('\n').map((line, index) => (
        <span key={`${keyPrefix}-${index}`} className={className}>
            <span className={css.gutter} aria-hidden>
                {' '}
            </span>
            <code className={css.lineCode}>{line}</code>
        </span>
    ));
}

/**
 * Compact terminal for a `bash` tool call. Chrome lives in ToolResultPanel;
 * this file renders the `$` command row plus stdout / stderr.
 */
export const BashToolResult = memo(function BashToolResult({
    view,
    running = false,
    canCollapse,
    reasonTone,
}: BashToolResultProps) {
    const failed = view.exitCode !== null && view.exitCode !== 0;
    const stderr = view.stderr.trimEnd();
    const stdout = view.stdout.trimEnd();
    const exitCode = view.exitCode;
    const highlighted = useMemo(() => highlightCommandTree(view.command, view.language), [view.command, view.language]);

    return (
        <ToolResultPanel
            compact
            running={running}
            canCollapse={canCollapse ?? isSingleLineCommand(view.command)}
            reasonTone={reasonTone}
            icon={<CommandLineIcon width={14} height={14} aria-hidden />}
            title={view.title}
            reason={view.reason}
            footer={
                view.truncated ? (
                    <p className={css.truncated}>
                        <Trans>Output truncated</Trans>
                    </p>
                ) : null
            }
        >
            {(wrap) => (
                <ToolResultPanelBody wrap={wrap} follow={running}>
                    <span className={css.line}>
                        <span className={css.gutter} aria-hidden>
                            $
                        </span>
                        <code className={css.lineCode}>{renderHighlightNodes(highlighted)}</code>
                    </span>
                    {stdout ? renderPlainLines(stdout, 'out', css.line) : null}
                    {stderr ? renderPlainLines(stderr, 'err', classNames(css.line, css.lineStderr)) : null}
                    {!stdout && !stderr && failed ? (
                        <span className={classNames(css.line, css.lineStderr)}>
                            <span className={css.gutter} aria-hidden>
                                {' '}
                            </span>
                            <code className={css.lineCode}>
                                <Trans>exit {exitCode}</Trans>
                            </code>
                        </span>
                    ) : null}
                </ToolResultPanelBody>
            )}
        </ToolResultPanel>
    );
});
