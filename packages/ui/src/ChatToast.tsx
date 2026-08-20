'use client';

import SuccessCircleIcon from '@dimensiondev/assets/circle-success.svg';
import CloseIcon from '@dimensiondev/assets/close.svg';
import ErrorCircleIcon from '@dimensiondev/assets/error-circle.svg';
import { memo } from 'react';

export interface ChatToastState {
    type: 'success' | 'error';
    message: string;
}

interface ChatToastProps extends ChatToastState {
    dismissLabel: string;
    onClose: () => void;
}

export const ChatToast = memo(function ChatToast({ type, message, dismissLabel, onClose }: ChatToastProps) {
    return (
        <div className="bg-lightBg text-main mb-2 flex w-full items-center gap-2 rounded-xl px-4 py-2 text-xs">
            {type === 'success' ? (
                <SuccessCircleIcon width={16} height={16} className="text-success shrink-0" />
            ) : (
                <ErrorCircleIcon width={16} height={16} className="shrink-0" />
            )}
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
