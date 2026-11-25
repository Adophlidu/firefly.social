import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { memo, type ReactNode } from 'react';

export const GhostError = memo(function GhostError({ error, fallback }: { error?: Error; fallback: ReactNode }) {
    return <NoResultsFallback message={error?.message ?? fallback} />;
});
