import GhostHoleIcon from '@dimensiondev/assets/ghost.svg';
import { memo, type ReactNode } from 'react';

export const GhostError = memo(function GhostError({ error, fallback }: { error?: Error; fallback: ReactNode }) {
    return (
        <div className="flex flex-col items-center">
            <GhostHoleIcon width={160} height={128} className="text-third" />
            <p className="mt-10 text-center text-sm">{error?.message ?? fallback}</p>
        </div>
    );
});
