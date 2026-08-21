'use client';

import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import css from '#/components/BashToolResult.module.css';
import type { BashResultView } from '#/lib/parseBashResult.js';

interface BashToolResultProps {
    view: BashResultView;
}

/**
 * Compact terminal for a `bash` tool call: the command on a `$` prompt,
 * then stdout / stderr. Always shown under the tool row — bash output is
 * the thing the user wants to read, not a JSON blob behind a chevron.
 */
export const BashToolResult = memo(function BashToolResult({ view }: BashToolResultProps) {
    const failed = view.exitCode !== null && view.exitCode !== 0;
    const stderr = view.stderr.trimEnd();
    const stdout = view.stdout.trimEnd();
    const exitCode = view.exitCode;

    return (
        <div className={css.terminal}>
            <pre className={css.body}>
                <span className={css.prompt}>$ </span>
                <span className={css.command}>{view.command}</span>
                {stdout ? `\n${stdout}` : null}
                {stderr ? (
                    <>
                        {'\n'}
                        <span className={css.stderr}>{stderr}</span>
                    </>
                ) : null}
                {!stdout && !stderr && failed ? (
                    <>
                        {'\n'}
                        <span className={css.failed}>
                            <Trans>exit {exitCode}</Trans>
                        </span>
                    </>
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
