'use client';

import '#/Highlight.css';

import { classNames } from '@dimensiondev/utils/classNames';
import { memo, type ReactNode, useMemo, useState } from 'react';

import css from '#/BashToolResult.module.css';
import { type HighlightNode, highlightSourceLines, highlightSourceTree } from '#/highlightCommand.js';
import type { FileDiffLine, FileDiffLineKind, FileWriteView } from '#/parseFileWrite.js';
import { ToolResultWrapModes } from '#/ToolResultWrapModes.js';

interface FileToolResultProps {
    view: FileWriteView;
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
 * Compact card for a `write_file` tool call: same chrome as CodeBlock
 * (title bar, wrap toggle, then a code body), with add/delete rows colored
 * like a diff and syntax highlighting from the file extension.
 */
export const FileToolResult = memo(function FileToolResult({ view }: FileToolResultProps) {
    const [wrap, setWrap] = useState(true);
    const highlighted = useMemo(() => highlightDiffLines(view.lines, view.language), [view.language, view.lines]);

    return (
        <div className={css.terminal}>
            <div className={classNames(css.header, css.fileHeader)}>
                <div className={css.headerCopy}>
                    <p className={css.title}>{view.title}</p>
                    {view.reason ? <p className={css.reason}>{view.reason}</p> : null}
                </div>
                <ToolResultWrapModes wrap={wrap} onWrapChange={setWrap} />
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
