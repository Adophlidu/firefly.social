'use client';

import { CheckCircleIcon, XCircleIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { memo } from 'react';

export interface ChatToastState {
    type: 'success' | 'error';
    message: string;
}

interface ChatToastProps extends ChatToastState {
    onClose: () => void;
}

export const ChatToast = memo(function ChatToast({ type, message, onClose }: ChatToastProps) {
    return (
        <div className="mb-2 flex w-full items-center gap-2 rounded-xl bg-lightBg px-4 py-2 text-xs text-main">
            {type === 'success' ? (
                <CheckCircleIcon width={16} height={16} className="shrink-0 text-success" />
            ) : (
                <XCircleIcon width={16} height={16} className="shrink-0 text-danger" />
            )}
            <span className="min-w-0 flex-1">{message}</span>
            <button
                type="button"
                aria-label="Dismiss"
                className="shrink-0 rounded p-0.5 hover:bg-line"
                onClick={onClose}
            >
                <XMarkIcon width={14} height={14} />
            </button>
        </div>
    );
});
