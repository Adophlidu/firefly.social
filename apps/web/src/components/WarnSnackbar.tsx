'use client';

import { ClipboardCheckIcon } from '@dimensiondev/icons/ClipboardCheckIcon';
import { CopyIcon } from '@dimensiondev/icons/CopyIcon';
import { InfoCircleIcon } from '@dimensiondev/icons/InfoCircleIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { SNACKBAR_SURFACE_CLASS, useSnackbar } from '@dimensiondev/ui/Snackbar';
import { Trans } from '@lingui/react/macro';
import { useCallback, useState } from 'react';

import type { ErrorReportSnackbarProps } from '#/components/ErrorReportSnackbar.js';
import { useCopyText } from '#/hooks/useCopyText.js';

export function WarnSnackbar({ id, detail, message, ref }: ErrorReportSnackbarProps) {
    const { closeSnackbar } = useSnackbar();
    const [expanded, setExpanded] = useState(false);

    const handleExpandClick = useCallback(() => {
        setExpanded((oldExpanded) => !oldExpanded);
    }, []);

    const handleDismiss = useCallback(() => {
        closeSnackbar(id);
    }, [id, closeSnackbar]);

    const [title, setTitle] = useState(message);

    const name = typeof title !== 'object' ? `${title}` : 'Something wrong';
    const description = typeof detail !== 'object' ? `${detail}` : 'Something wrong';

    const [copied, handleCopy] = useCopyText(`${name}\n\n${description}`, { enqueueSuccessMessage: false });

    return (
        <div ref={ref} className={SNACKBAR_SURFACE_CLASS}>
            <div className="w-full text-sm">
                <div className="p-2 pl-3">
                    <div className="flex max-w-[400px] items-center">
                        <div className="mr-auto flex grow cursor-pointer items-center" onClick={handleExpandClick}>
                            <div className="mr-1 inline-block p-2">
                                <InfoCircleIcon className="size-5" />
                            </div>
                            <div
                                className="break-word font-bold"
                                ref={(node) => {
                                    // convert jsx to string is too complicated, but in favor of DOM api, it's simple
                                    if (typeof message !== 'object' || !node) return;
                                    setTitle(node.innerText.replaceAll('\n', ' '));
                                }}
                            >
                                {message}
                            </div>
                        </div>
                        <CloseButton className="ml-4" size="sm" onClick={handleDismiss} />
                    </div>
                </div>
                {detail ? (
                    <div>
                        {expanded ? (
                            <div
                                className="max-h-[90px] max-w-[400px] overflow-auto break-words p-4 pt-0"
                                style={{ scrollbarWidth: 'none' }}
                            >
                                <div className="whitespace-pre-wrap text-sm text-second">{detail}</div>
                            </div>
                        ) : null}
                        <div className="flex px-4 pb-2">
                            <div
                                className="inline-block cursor-pointer text-second underline hover:text-main"
                                onClick={handleExpandClick}
                            >
                                {expanded ? <Trans>Show less</Trans> : <Trans>Show more</Trans>}
                            </div>
                            <ClickableButton
                                className="ml-auto inline-flex cursor-pointer items-center text-second hover:text-main"
                                onClick={() => handleCopy()}
                                aria-label={copied ? 'Copied' : 'Copy warning details'}
                            >
                                {copied ? (
                                    <ClipboardCheckIcon className="mr-1 size-3" />
                                ) : (
                                    <CopyIcon className="mr-1 size-3" />
                                )}
                                {copied ? <Trans>Copied</Trans> : <Trans>Copy</Trans>}
                            </ClickableButton>
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
