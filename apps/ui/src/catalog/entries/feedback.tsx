import '@dimensiondev/ui/FootballLoading.css';

import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { FootballLoading } from '@dimensiondev/ui/FootballLoading';
import { Loading } from '@dimensiondev/ui/Loading';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';

import type { CatalogCategory } from '#/catalog/types.js';
import { ElementAnchorDemo } from '#/components/catalog/ElementAnchorDemo.js';
import { ErrorBoundaryDemo } from '#/components/catalog/ErrorBoundaryDemo.js';
import { NotFoundDemo } from '#/components/catalog/NotFoundDemo.js';
import { SnackbarDemo } from '#/components/catalog/SnackbarDemo.js';
import { Swatch } from '#/components/catalog/Swatch.js';

export const feedbackCategory: CatalogCategory = {
    slug: 'feedback',
    label: 'Feedback',
    description: 'Loading states, snackbars, and empty states.',
    entries: [
        {
            slug: 'loading',
            title: 'Loading',
            description: 'Live @dimensiondev/ui/LoadingIcon and @dimensiondev/ui/Loading.',
            render: (
                <>
                    <Swatch label="small">
                        <LoadingIcon size={16} />
                    </Swatch>
                    <Swatch label="default (24px)">
                        <LoadingIcon />
                    </Swatch>
                    <Swatch label="panel">
                        <Loading className="h-24 w-40 rounded-xl border border-line" minHeight="auto" />
                    </Swatch>
                    <Swatch label="football (FIFA-branded)">
                        <FootballLoading minHeight="auto" size={40} />
                    </Swatch>
                </>
            ),
            usage: `import { Loading } from '@dimensiondev/ui/Loading';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';

<LoadingIcon size={16} />
<LoadingIcon />
<Loading className="h-24 w-40 rounded-xl border border-line" minHeight="auto" />`,
        },
        {
            slug: 'element-anchor',
            title: 'Element Anchor',
            description:
                'Live @dimensiondev/ui/ElementAnchor — invisible intersection-observer trigger (rootMargin: 200px) used for infinite-scroll "load more" pagination.',
            render: <ElementAnchorDemo />,
            usage: `import { ElementAnchor } from '@dimensiondev/ui/ElementAnchor';

<ElementAnchor callback={() => fetchNextPage()}>
  {isFetchingNextPage ? <Loading /> : null}
</ElementAnchor>`,
        },
        {
            slug: 'snackbar',
            title: 'Snackbar',
            description:
                'Live @dimensiondev/ui/Snackbar — SnackbarContent variants plus enqueue triggers via SnackbarProvider.',
            render: <SnackbarDemo />,
            usage: `import { SnackbarContent, SnackbarProvider, useSnackbar } from '@dimensiondev/ui/Snackbar';

<SnackbarProvider maxSnack={3} autoHideDuration={3000} anchorOrigin={{ vertical: 'top', horizontal: 'right' }} classes={{}}>
  <EnqueueButton />
</SnackbarProvider>

<SnackbarContent variant="success">Changes saved</SnackbarContent>`,
        },
        {
            slug: 'no-results-fallback',
            title: 'No Results Fallback',
            description: 'Live @dimensiondev/ui/NoResultsFallback component.',
            render: <NoResultsFallback message="There is no data available for display." />,
            usage: `import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';

<NoResultsFallback message="There is no data available for display." />`,
        },
        {
            slug: 'circle-checkbox',
            title: 'Circle Checkbox',
            description: 'Live @dimensiondev/ui/CircleCheckboxIcon component.',
            render: (
                <>
                    <Swatch label="checked">
                        <CircleCheckboxIcon size={20} checked />
                    </Swatch>
                    <Swatch label="unchecked">
                        <CircleCheckboxIcon size={20} checked={false} />
                    </Swatch>
                </>
            ),
            usage: `import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';

<CircleCheckboxIcon size={20} checked />
<CircleCheckboxIcon size={20} checked={false} />`,
        },
        {
            slug: 'error-boundary',
            title: 'Error Boundary',
            description:
                'Live @dimensiondev/ui/ErrorBoundary — a class-based error boundary with @dimensiondev/exception-tracker reporting and chunk-load-error auto-recovery baked in. renderCrash is a required render prop (no default crash UI); shouldRethrow lets a caller escalate specific errors past this boundary instead of showing the crash UI. apps/web wraps this with FireflyUnauthorizedError as shouldRethrow and its own CrashUI (dev-panel copy-report button, useDeveloperSettingsStore) in components/ErrorBoundary/index.tsx. Click "Crash it" below (auto-report disabled for this demo).',
            render: <ErrorBoundaryDemo />,
            usage: `import { ErrorBoundary } from '@dimensiondev/ui/ErrorBoundary';

<ErrorBoundary
  shouldRethrow={(error) => MyAppSpecificError.is(error)}
  renderCrash={({ error, onRetry }) => (
    <CrashCard type={error.type} message={error.message} onRetry={onRetry} />
  )}
>
  {children}
</ErrorBoundary>`,
        },
        {
            slug: 'not-found',
            title: 'Not Found',
            description:
                'Live @dimensiondev/ui/NotFound — ghost-icon empty state with an optional sticky back-header slot and an optional "search instead" link. Decoupled from the app\'s Comeback/Link/resolveSearchUrl via header/search.href/LinkComponent props; apps/web\'s wrapper (components/NotFound.tsx) supplies all three with the original text/backText/search prop shape unchanged, so all 13 existing call sites needed zero changes.',
            render: <NotFoundDemo />,
            usage: `import { NotFound } from '@dimensiondev/ui/NotFound';
import { Link } from '#/components/Link.js';

<NotFound
  text="Nothing here."
  header={{ backButton: <Comeback />, title: 'Post' }}
  search={{ text: 'Search instead', href: '/search?q=...' }}
  LinkComponent={Link}
/>`,
        },
    ],
};
