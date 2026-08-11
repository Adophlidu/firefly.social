'use client';

import type { ReactNode } from 'react';

export interface EmptyProps {
    keyword: string;
    message?: ReactNode;
    renderTitle: (keyword: string) => ReactNode;
    defaultMessage: ReactNode;
}

export function Empty({ keyword, message, renderTitle, defaultMessage }: EmptyProps) {
    return (
        <div className="mx-16">
            <div className="text-main text-sm">{renderTitle(keyword)}</div>
            <p className="text-second mt-4 text-center text-sm">{message || defaultMessage}</p>
        </div>
    );
}
