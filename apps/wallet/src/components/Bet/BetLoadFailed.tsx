import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { Trans } from '@lingui/react/macro';

export function BetLoadFailed({ reset }: { reset?: () => void }) {
    return (
        <div className="flex h-screen w-full flex-col">
            <LoadErrorFallback fill message={<Trans>Failed to load</Trans>} onRetry={reset} />
        </div>
    );
}
