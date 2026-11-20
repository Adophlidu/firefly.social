'use client';

import { useRouter } from '@bprogress/next';
import { ActivityStatus, PageRoute } from '@dimensiondev/enums';
import { Modal } from '@dimensiondev/ui/Modal';
import { Trans } from '@lingui/react/macro';
import { type ReactNode, useCallback, useEffect } from 'react';

import type { ActivityInfoResponse } from '#/providers/types/Firefly.js';

interface Props {
    data: Pick<Required<ActivityInfoResponse>['data'], 'status'>;
    open?: boolean;
    buttonText?: ReactNode;
    onClose?: () => void;
}

export function ActivityEndedDialog({ buttonText, data, open = true, onClose: onCloseProp }: Props) {
    const router = useRouter();
    const navigateToEvents = useCallback(() => {
        router.replace(PageRoute.Events);
    }, [router]);
    const onClose = onCloseProp ?? navigateToEvents;
    // Opened over the /events Virtuoso list: body position:fixed makes scrollY read 0 and
    // the list flickers / jumps. Skip that lock and freeze overflow on <html> instead.
    const lockScroll = !onCloseProp;

    useEffect(() => {
        if (!open || lockScroll) return;
        const root = document.documentElement;
        const previous = root.style.overflow;
        root.style.overflow = 'hidden';
        return () => {
            root.style.overflow = previous;
        };
    }, [open, lockScroll]);

    return (
        <Modal open={!!open && data.status === ActivityStatus.Ended} onClose={onClose} lockScroll={lockScroll}>
            <div className="relative w-[359px] rounded-xl bg-bgModal transition-all">
                <div className="relative inline-flex h-12 w-full items-center justify-center gap-2 rounded-t-xl pt-6 text-center">
                    <div className="text-lg font-bold leading-6 text-main">
                        <Trans>Event Ended!</Trans>
                    </div>
                </div>
                <div className="p-6">
                    <p className="mb-6 text-sm font-medium leading-6 text-second">
                        <Trans>
                            This event has ended.
                            <br />
                            Stay tuned for what&#39;s next!
                        </Trans>
                    </p>
                    <button
                        className="flex h-12 w-full items-center justify-center rounded-full border border-current px-4 text-center text-base font-bold leading-8"
                        onClick={onClose}
                    >
                        {buttonText ?? <Trans>Back to list</Trans>}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
