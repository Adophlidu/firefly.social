'use client';

import type { ReactNode } from 'react';

export interface ProtectedPostsMessageProps {
    titleLabel: ReactNode;
    messageLabel: ReactNode;
}

export function ProtectedPostsMessage({ titleLabel, messageLabel }: ProtectedPostsMessageProps) {
    return (
        <div className="flex flex-col">
            <div className="text-second mt-[42px] text-lg">{titleLabel}</div>
            <div className="text-second mt-6 text-base">{messageLabel}</div>
        </div>
    );
}
