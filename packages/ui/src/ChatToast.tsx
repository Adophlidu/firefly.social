'use client';

import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { memo } from 'react';

export interface ChatToastState {
    type: 'success' | 'error' | 'info';
    message: string;
}

interface ChatToastProps extends ChatToastState {
    dismissLabel: string;
    onClose: () => void;
}

function ToastIcon({ type }: { type: ChatToastState['type'] }) {
    switch (type) {
        case 'success':
            return <CheckIcon width={16} height={16} className="text-success shrink-0" />;
        case 'info':
            return <AlertCircleIcon width={16} height={16} className="text-link shrink-0" />;
        case 'error':
            return <CloseIcon width={16} height={16} className="text-danger shrink-0" />;
    }
}

export const ChatToast = memo(function ChatToast({ type, message, dismissLabel, onClose }: ChatToastProps) {
    return (
        <div className="border-line bg-primaryBottom text-main shadow-popover flex w-full items-center gap-2 rounded-xl border px-4 py-2 text-xs">
            <ToastIcon type={type} />
            <span className="min-w-0 flex-1">{message}</span>
            <button
                type="button"
                aria-label={dismissLabel}
                className="hover:bg-line shrink-0 rounded p-0.5"
                onClick={onClose}
            >
                <CloseIcon width={14} height={14} />
            </button>
        </div>
    );
});
