'use client';

import { CodeIcon } from '@dimensiondev/icons/CodeIcon';
import { TerminalIcon } from '@dimensiondev/icons/TerminalIcon';
import { FileDiffStat } from '@dimensiondev/ui/CodeToolResult';
import { ToolResultPanel, ToolResultPanelBody } from '@dimensiondev/ui/ToolResultPanel';
import css from '@dimensiondev/ui/ToolResultPanel.module.css';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo, type ReactNode } from 'react';

function PanelLine({ gutter, children, className }: { gutter: string; children: ReactNode; className?: string }) {
    return (
        <span className={className ?? css.line}>
            <span className={css.gutter} aria-hidden>
                {gutter}
            </span>
            <code className={css.lineCode}>{children}</code>
        </span>
    );
}

export const ToolResultPanelCollapsedDemo = memo(function ToolResultPanelCollapsedDemo() {
    return (
        <div className="w-full">
            <ToolResultPanel
                canCollapse
                icon={<TerminalIcon width={14} height={14} aria-hidden />}
                title="echo hello"
                reason="Shared panel chrome"
            >
                {(wrap) => (
                    <ToolResultPanelBody wrap={wrap}>
                        <PanelLine gutter="$">echo hello</PanelLine>
                        <PanelLine gutter=" ">hello</PanelLine>
                    </ToolResultPanelBody>
                )}
            </ToolResultPanel>
        </div>
    );
});

export const ToolResultPanelOpenDemo = memo(function ToolResultPanelOpenDemo() {
    return (
        <div className="w-full">
            <ToolResultPanel
                icon={<CodeIcon width={14} height={14} aria-hidden />}
                title="notes.md"
                reason="Stays open when canCollapse is off"
                trailing={<FileDiffStat stat={{ additions: 2, deletions: 0 }} />}
            >
                {(wrap) => (
                    <ToolResultPanelBody wrap={wrap}>
                        <PanelLine gutter="+" className={classNames(css.line, css.lineAdd)}>
                            first line
                        </PanelLine>
                        <PanelLine gutter="+" className={classNames(css.line, css.lineAdd)}>
                            second line
                        </PanelLine>
                    </ToolResultPanelBody>
                )}
            </ToolResultPanel>
        </div>
    );
});

export const ToolResultPanelRunningDemo = memo(function ToolResultPanelRunningDemo() {
    return (
        <div className="w-full">
            <ToolResultPanel
                compact
                running
                canCollapse
                icon={<TerminalIcon width={14} height={14} aria-hidden />}
                title="pnpm test"
                reason="Title pulses while running"
            >
                {(wrap) => (
                    <ToolResultPanelBody wrap={wrap}>
                        <PanelLine gutter="$">pnpm test</PanelLine>
                    </ToolResultPanelBody>
                )}
            </ToolResultPanel>
        </div>
    );
});

const OVERFLOW_LINES = Array.from({ length: 36 }, (_, index) => `export const value${index + 1} = ${index + 1};`);

export const ToolResultPanelOverflowDemo = memo(function ToolResultPanelOverflowDemo() {
    return (
        <div className="w-full">
            <ToolResultPanel
                icon={<CodeIcon width={14} height={14} aria-hidden />}
                title="constants.ts"
                reason="Body starts at half height; hover and click the fade to expand"
            >
                {(wrap) => (
                    <ToolResultPanelBody wrap={wrap}>
                        {OVERFLOW_LINES.map((line, index) => (
                            <PanelLine key={line} gutter={String(index + 1)}>
                                {line}
                            </PanelLine>
                        ))}
                    </ToolResultPanelBody>
                )}
            </ToolResultPanel>
        </div>
    );
});
