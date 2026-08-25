'use client';

import '#/Highlight.css';

import { classNames } from '@dimensiondev/utils/classNames';
import { CodeBracketIcon } from '@heroicons/react/24/outline';
import { memo, type ReactNode, useMemo } from 'react';

import { type HighlightNode, highlightSourceLines, highlightSourceTree } from '#/highlightCommand.js';
import type { FileDiffStat as FileDiffStatView } from '#/parseFileDiff.js';
import {
    type FileDiffLine,
    type FileDiffLineKind,
    fileDiffStatFromLines,
    type FileWriteView,
} from '#/parseFileWrite.js';
import { ToolResultPanel, ToolResultPanelBody } from '#/ToolResultPanel.js';
import css from '#/ToolResultPanel.module.css';

interface CodeToolResultProps {
    view: FileWriteView;
    /** Explicit counts from the tool output; omitted callers count from `view.lines`. */
    stat?: FileDiffStatView | null;
    /** Pulse the header title while the write is still in flight. */
    running?: boolean;
}

export const FileDiffStat = memo(function FileDiffStat({
    stat,
    className,
}: {
    stat: FileDiffStatView;
    className?: string;
}) {
    return (
        <span className={classNames(css.diffStat, className)}>
            {stat.additions > 0 ? <span className={css.diffStatAdd}>+{stat.additions}</span> : null}
            {stat.deletions > 0 ? <span className={css.diffStatDelete}>-{stat.deletions}</span> : null}
        </span>
    );
});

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
 * Compact card for a `write_file` tool call. Chrome lives in ToolResultPanel;
 * this file renders the add / delete / gap body.
 */
export const CodeToolResult = memo(function CodeToolResult({ view, stat, running = false }: CodeToolResultProps) {
    const highlighted = useMemo(() => highlightDiffLines(view.lines, view.language), [view.language, view.lines]);
    const diffStat = stat === undefined ? fileDiffStatFromLines(view.lines) : stat;

    return (
        <ToolResultPanel
            canCollapse={view.lines.length === 1}
            running={running}
            icon={<CodeBracketIcon width={14} height={14} aria-hidden />}
            title={view.title}
            reason={view.reason}
            trailing={diffStat ? <FileDiffStat stat={diffStat} /> : null}
        >
            {(wrap) => (
                <ToolResultPanelBody wrap={wrap} follow={running}>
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
                </ToolResultPanelBody>
            )}
        </ToolResultPanel>
    );
});
