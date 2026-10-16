import { ArrowUpIcon } from '@dimensiondev/icons/ArrowUpIcon';
import { AttachmentIcon } from '@dimensiondev/icons/AttachmentIcon';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

/** A static, blurred stand-in for the chat home so gated users never load the chat itself. */
export const ChatAccessPlaceholder = memo(function ChatAccessPlaceholder() {
    return (
        <div
            aria-hidden
            inert
            className="pointer-events-none flex size-full select-none flex-col items-center justify-center gap-6 px-4 blur-[6px]"
        >
            <h1 className="text-center text-4xl font-bold text-main md:text-5xl">
                <Trans>Web3, answered.</Trans>
            </h1>
            <div className="flex h-[62px] w-full max-w-[760px] items-center gap-3 rounded-full bg-primaryBottom px-4 shadow-[0_4px_20px_0_rgba(0,0,0,0.06)]">
                <AttachmentIcon width={20} height={20} className="text-second" />
                <span className="flex-1 text-sm text-third">
                    <Trans>Ask anything</Trans>
                </span>
                <span className="flex size-10 items-center justify-center rounded-full bg-third text-white">
                    <ArrowUpIcon width={20} height={20} />
                </span>
            </div>
            <div className="grid w-full max-w-[760px] grid-cols-1 gap-3.5 md:grid-cols-3">
                {[0, 1, 2].map((index) => (
                    <div key={index} className="flex h-[102px] flex-col gap-2 rounded-2xl bg-primaryBottom p-4">
                        <span className="h-4 w-2/3 rounded bg-line" />
                        <span className="h-3 w-full rounded bg-line" />
                        <span className="h-3 w-1/2 rounded bg-line" />
                    </div>
                ))}
            </div>
        </div>
    );
});
