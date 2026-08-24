'use client';

import '#/Highlight.css';

import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useMemo, useState } from 'react';

import css from '#/BashToolResult.module.css';
import { highlightCommandTree, type HighlightNode } from '#/highlightCommand.js';
import type { BashResultView } from '#/parseBashResult.js';
import { ToolResultWrapModes } from '#/ToolResultWrapModes.js';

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
 * Compact terminal for a `bash` tool call: same chrome as FileToolResult /
 * CodeBlock (title bar, wrap toggle, then a code body). The command is a
 * `$` gutter row; stdout and stderr follow as code rows.
 */
export const BashToolResult = memo(function BashToolResult({ view }: BashToolResultProps) {
    const [wrap, setWrap] = useState(true);
    const failed = view.exitCode !== null && view.exitCode !== 0;
    const stderr = view.stderr.trimEnd();
    const stdout = view.stdout.trimEnd();
    const exitCode = view.exitCode;
    const highlighted = useMemo(() => highlightCommandTree(view.command, view.language), [view.command, view.language]);

    return (
        <div className={css.terminal}>
            <div className={classNames(css.header, css.fileHeader)}>
                <div className={css.headerCopy}>
                    <span className={css.title}>{view.title}</span>
                    {view.reason ? <span className={css.reason}>{view.reason}</span> : null}
                </div>
                <ToolResultWrapModes wrap={wrap} onWrapChange={setWrap} />
            </div>
            <pre className={classNames(css.body, css.diffBody, wrap ? css.diffWrap : css.diffNoWrap)}>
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
            </pre>
            {view.truncated ? (
                <p className={css.truncated}>
                    <Trans>Output truncated</Trans>
                </p>
            ) : null}
        </div>
    );
});
