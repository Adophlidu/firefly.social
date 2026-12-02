'use client';

import { ArrowUpIcon } from '@dimensiondev/icons/ArrowUpIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { AnimatePresence, motion } from 'framer-motion';
import { memo, type ReactNode } from 'react';

interface ChatSettingsAgentComposerProps {
    value: string;
    onChange: (value: string) => void;
    onSend: () => void;
    placeholder: string;
    /** A turn is running: the textarea locks and `busyHint` floats above it. */
    busy: boolean;
    busyHint: ReactNode;
    busyLabel: string;
    sendLabel: string;
    /** Keeps the textarea editable while busy, e.g. to type a free-form answer. */
    editableWhileBusy?: boolean;
    disabled?: boolean;
    error?: string | null;
    /** Rendered above the composer, e.g. a card the agent is waiting on. */
    children?: ReactNode;
}

/**
 * Bottom composer for the Memory and Skills settings screens: what the user
 * types goes to the agent on a hidden settings channel.
 */
export const ChatSettingsAgentComposer = memo(function ChatSettingsAgentComposer({
    value,
    onChange,
    onSend,
    placeholder,
    busy,
    busyHint,
    busyLabel,
    sendLabel,
    editableWhileBusy,
    disabled,
    error,
    children,
}: ChatSettingsAgentComposerProps) {
    const locked = (busy && !editableWhileBusy) || !!disabled;
    const canSend = !locked && value.trim().length > 0;

    return (
        <div className="relative shrink-0 pt-3">
            {children}
            {/* Floated above the composer so show/hide never shifts the list layout. */}
            <AnimatePresence>
                {busy && !children ? (
                    <motion.p
                        key="busy-hint"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="pointer-events-none absolute inset-x-0 bottom-full mb-1 text-xs text-second"
                    >
                        {busyHint}
                    </motion.p>
                ) : null}
            </AnimatePresence>
            <div
                className={cn('flex items-end gap-2 rounded-2xl bg-lightBg px-3 py-2', {
                    'opacity-80': locked,
                })}
            >
                <textarea
                    rows={1}
                    value={value}
                    disabled={locked}
                    placeholder={placeholder}
                    aria-label={placeholder}
                    onChange={(event) => onChange(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
                        event.preventDefault();
                        if (canSend) onSend();
                    }}
                    className="max-h-28 min-h-6 flex-1 resize-none border-0 bg-transparent px-0 py-1.5 text-base text-main outline-none placeholder:text-third focus:ring-0 disabled:cursor-not-allowed md:text-sm"
                />
                <IconButton
                    icon={ArrowUpIcon}
                    label={locked && busy ? busyLabel : sendLabel}
                    size="md"
                    shape="circle"
                    loading={busy ? locked : false}
                    disabled={!canSend}
                    className="shrink-0 bg-main text-primaryBottom hover:bg-main/90 active:bg-main/90 disabled:opacity-40"
                    onClick={onSend}
                />
            </div>
            {error ? <p className="pt-2 text-xs text-danger">{error}</p> : null}
        </div>
    );
});
