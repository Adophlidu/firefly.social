import type { ReactNode } from 'react';

export function VirtualListFooterBottomText({ text }: { text: ReactNode }) {
    return <div className="text-secondary flex items-center justify-center p-6 text-base">{text}</div>;
}
