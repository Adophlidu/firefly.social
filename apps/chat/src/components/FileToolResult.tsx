'use client';

import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { Bars3Icon } from '@heroicons/react/24/outline';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, useMemo, useState } from 'react';

import css from '#/components/BashToolResult.module.css';
import { type HighlightNode, highlightSourceLines, highlightSourceTree } from '#/lib/highlightCommand.js';
import type { FileDiffLine, FileDiffLineKind, FileWriteView } from '#/lib/parseFileWrite.js';

interface FileToolResultProps {
    view: FileWriteView;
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

function gutterMark(kind: FileDiffLineKind): string {
    if (kind === 'add') return '+';
    if (kind === 'delete') return '-';
    return ' ';
}

function highlightDiffLines(lines: readonly FileDiffLine[], language: string): HighlightNode[][] {
    if (lines.length === 0) return [];

    const codeLines = lines.filter((line) => line.kind !== 'gap');
    const firstKind = codeLines[0]?.kind;
    const mixed =
        firstKind !== undefined &&
        (codeLines.some((line) => line.kind !== firstKind) || codeLines.length !== lines.length);
    if (!mixed) {
        const trees = highlightSourceLines(lines.map((line) => line.text).join('\n'), language);
        return lines.map((_, index) => trees[index] ?? []);
    }

    return lines.map((line) => (line.kind === 'gap' ? [] : highlightSourceTree(line.text, language)));
}

/**
 * Compact card for a `write_file` tool call: same chrome as the bash
 * terminal (title bar, then a code body), with add/delete rows colored
 * like a diff and syntax highlighting from the file extension. Wrap can
 * be toggled so long lines either break or scroll horizontally.
 */
export const FileToolResult = memo(function FileToolResult({ view }: FileToolResultProps) {
    const { t } = useLingui();
    const [wrap, setWrap] = useState(true);
    const highlighted = useMemo(() => highlightDiffLines(view.lines, view.language), [view.language, view.lines]);

    return (
        <div className={css.terminal}>
            <div className={classNames(css.header, css.fileHeader)}>
                <div className={css.headerCopy}>
                    <p className={css.title}>{view.title}</p>
                    {view.reason ? <p className={css.reason}>{view.reason}</p> : null}
                </div>
                <div className={css.wrapModes} role="group" aria-label={t`Line wrap`}>
                    <Tooltip content={t`Wrap`} placement="top">
                        <button
                            type="button"
                            className={classNames(css.wrapMode, { [css.wrapModeActive]: wrap })}
                            aria-label={t`Wrap`}
                            aria-pressed={wrap}
                            onClick={() => setWrap(true)}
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
                            onClick={() => setWrap(false)}
                        >
                            <Bars3Icon width={14} height={14} aria-hidden />
                        </button>
                    </Tooltip>
                </div>
            </div>
            <pre className={classNames(css.body, css.diffBody, wrap ? css.diffWrap : css.diffNoWrap)}>
                {view.lines.map((line, index) =>
                    line.kind === 'gap' ? (
                        <span key={index} className={css.lineGap} aria-hidden>
                            ···
                        </span>
                    ) : (
                        <span
                            key={index}
                            className={classNames(css.line, {
                                [css.lineAdd]: line.kind === 'add',
                                [css.lineDelete]: line.kind === 'delete',
                            })}
                        >
                            <span
                                className={classNames(css.gutter, {
                                    [css.gutterAdd]: line.kind === 'add',
                                    [css.gutterDelete]: line.kind === 'delete',
                                })}
                                aria-hidden
                            >
                                {gutterMark(line.kind)}
                            </span>
                            <code className={css.lineCode}>{renderHighlightNodes(highlighted[index] ?? [])}</code>
                        </span>
                    ),
                )}
            </pre>
        </div>
    );
});
