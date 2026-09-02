'use client';

import { memo } from 'react';

export interface ClientToolCardProps {
    name: string;
    payload: Record<string, unknown>;
}

/**
 * Placeholder renderer for an agent client-tool payload. Real widgets
 * (price chart, sandbox preview, …) replace this JSON card later.
 */
export const ClientToolCard = memo(function ClientToolCard({ name, payload }: ClientToolCardProps) {
    return (
        <div className="border-line bg-lightBg my-4 w-full min-w-0 overflow-hidden rounded-2xl border">
            <div className="border-line text-main truncate border-b px-3 py-2 font-mono text-xs font-medium">
                {name}
            </div>
            <pre className="text-second !m-0 overflow-x-auto p-3 font-mono text-xs leading-5">
                {JSON.stringify(payload, null, 2)}
            </pre>
        </div>
    );
});
