'use client';

import { OpenUiReply } from '@dimensiondev/ui/openui/OpenUiReply';
import { memo, useEffect, useState } from 'react';

import { OPENUI_SAMPLES } from '#/components/catalog/product/openui/openUiSamples.js';

/** `followups` stands in for the chat's send box, so ActionChips draw and a tap shows what would be sent. */
export const OpenUiReplyDemo = memo(function OpenUiReplyDemo({
    source,
    followups = false,
}: {
    source: string;
    followups?: boolean;
}) {
    const [sent, setSent] = useState<string>();
    return (
        <div className="w-full min-w-0">
            <OpenUiReply onSendFollowup={followups ? setSent : undefined}>{source}</OpenUiReply>
            {sent ? <p>Would send: {sent}</p> : null}
        </div>
    );
});

const CHUNK = 6;
const TICK_MS = 60;
// Ticks the finished reply stays on screen before it replays.
const HOLD_TICKS = 40;

/** Replays a reply chunk by chunk, then loops, so the streaming states stay visible. */
export const OpenUiStreamingDemo = memo(function OpenUiStreamingDemo({
    source = OPENUI_SAMPLES.streaming,
}: {
    source?: string;
}) {
    const [length, setLength] = useState(0);

    useEffect(() => {
        let index = 0;
        let held = 0;
        const timer = window.setInterval(() => {
            if (index < source.length) {
                index = Math.min(index + CHUNK, source.length);
            } else {
                held += 1;
                if (held >= HOLD_TICKS) {
                    held = 0;
                    index = 0;
                }
            }
            setLength(index);
        }, TICK_MS);
        return () => window.clearInterval(timer);
    }, [source]);

    return (
        <div className="w-full min-w-0">
            <OpenUiReply streaming={length < source.length}>{source.slice(0, length)}</OpenUiReply>
        </div>
    );
});
