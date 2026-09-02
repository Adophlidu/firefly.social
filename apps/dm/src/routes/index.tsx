import { Loading } from '@dimensiondev/ui/Loading';
import { Trans } from '@lingui/react/macro';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/')({
    component: IndexRoute,
});

/**
 * Placeholder screen for the Phase 1 scaffold. It deliberately exercises the three
 * integrations the app depends on: @dimensiondev/ui components, Tailwind classes,
 * and the Lingui macro pipeline.
 */
function IndexRoute() {
    return (
        <main className="flex flex-1 flex-col items-center justify-center gap-3">
            <h1 className="text-xl font-bold text-main">
                <Trans>Firefly DM</Trans>
            </h1>
            <Loading minHeight={120} />
        </main>
    );
}
