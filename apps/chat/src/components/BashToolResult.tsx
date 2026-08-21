'use client';

import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useMemo } from 'react';

import css from '#/components/BashToolResult.module.css';
import { highlightCommandTree, type HighlightNode } from '#/lib/highlightCommand.js';
import type { BashResultView } from '#/lib/parseBashResult.js';

interface BashToolResultProps {
    view: BashResultView;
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

/**
 * Compact terminal for a `bash` tool call: a top bar with the program name
 * (and an optional reason), then the invoked statement syntax-highlighted on
 * a `$` prompt, then stdout / stderr in the same secondary color as other
 * tool results.
 */
export const BashToolResult = memo(function BashToolResult({ view }: BashToolResultProps) {
    const failed = view.exitCode !== null && view.exitCode !== 0;
    const stderr = view.stderr.trimEnd();
    const stdout = view.stdout.trimEnd();
    const exitCode = view.exitCode;
    const highlighted = useMemo(() => highlightCommandTree(view.command, view.language), [view.command, view.language]);

    return (
        <div className={css.terminal}>
            <div className={css.header}>
                <p className={css.title}>{view.title}</p>
                {view.reason ? <p className={css.reason}>{view.reason}</p> : null}
            </div>
            <pre className={css.body}>
                <span className={css.commandLine}>
                    <span className={css.prompt}>$ </span>
                    <code className={css.command}>{renderHighlightNodes(highlighted)}</code>
                </span>
                {stdout ? <span className={css.output}>{stdout}</span> : null}
                {stderr ? <span className={css.stderr}>{stderr}</span> : null}
                {!stdout && !stderr && failed ? (
                    <span className={css.failed}>
                        <Trans>exit {exitCode}</Trans>
                    </span>
                ) : null}
            </pre>
            {view.truncated ? (
                <p className={css.truncated}>
                    <Trans>Output truncated</Trans>
                </p>
            ) : null}
        </div>
    );
});
