import '@dimensiondev/ui/FootballLoading.css';

import { ActivityStatus, SnapshotState } from '@dimensiondev/enums';
import { ActivityStatusTag } from '@dimensiondev/ui/ActivityStatus';
import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';
import { CalendarCardSkeleton } from '@dimensiondev/ui/CalendarCardSkeleton';
import { CardSkeleton } from '@dimensiondev/ui/CardSkeleton';
import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { CollapsedContent } from '@dimensiondev/ui/CollapsedContent';
import { FootballLoading } from '@dimensiondev/ui/FootballLoading';
import { Loading } from '@dimensiondev/ui/Loading';
import { LoadingBase } from '@dimensiondev/ui/LoadingBase';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { MadeWithAITag } from '@dimensiondev/ui/MadeWithAITag';
import { NoAvailableWallet } from '@dimensiondev/ui/NoAvailableWallet';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { ProtectedPostsMessage } from '@dimensiondev/ui/ProtectedPostsMessage';
import { SnapshotStatus } from '@dimensiondev/ui/SnapshotStatus';
import { SportEventDetailSkeleton } from '@dimensiondev/ui/SportEventDetailSkeleton';
import { SportRecommendationsSkeleton } from '@dimensiondev/ui/SportRecommendationsSkeleton';

import type { CatalogCategory } from '#/catalog/types.js';
import { ElementAnchorDemo } from '#/components/catalog/ElementAnchorDemo.js';
import { EmptyDemo } from '#/components/catalog/EmptyDemo.js';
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
            slug: 'empty',
            title: 'Empty (Search)',
            description:
                'Live @dimensiondev/ui/Empty — search-results empty state (title + message). renderTitle is a required render-prop (keyword interpolation); defaultMessage is a required ReactNode shown whenever the optional message prop is falsy.',
            render: <EmptyDemo />,
            usage: `import { Empty } from '@dimensiondev/ui/Empty';
import { Trans } from '@lingui/react/macro';

<Empty
  keyword={searchKeyword}
  message={invalidQuery ? <Trans>Please enter at least 2 characters.</Trans> : undefined}
  renderTitle={(keyword) => <Trans>No results for &quot;{keyword}&quot;</Trans>}
  defaultMessage={<Trans>Try searching for something else.</Trans>}
/>`,
        },
        {
            slug: 'protected-posts-message',
            title: 'Protected Posts Message',
            description:
                "Live @dimensiondev/ui/ProtectedPostsMessage — empty state shown in place of a protected profile's post list. titleLabel/messageLabel are required ReactNode props.",
            render: (
                <ProtectedPostsMessage
                    titleLabel="These posts are protected"
                    messageLabel="Only approved followers can see these posts."
                />
            ),
            usage: `import { ProtectedPostsMessage } from '@dimensiondev/ui/ProtectedPostsMessage';
import { Trans } from '@lingui/react/macro';

<ProtectedPostsMessage
  titleLabel={<Trans>These posts are protected</Trans>}
  messageLabel={
    <Trans>
      Only approved followers can see these posts.
      <br />
      To request access, click Follow.
    </Trans>
  }
/>`,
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
        {
            slug: 'activity-status',
            title: 'Activity Status',
            description:
                'Live @dimensiondev/ui/ActivityStatus (ActivityStatusTag) — status pill for events/activities, styled per ActivityStatus enum value. label is a required ReactNode prop; apps/web wraps this with the lingui-translated text.',
            render: (
                <>
                    <Swatch label="ended">
                        <ActivityStatusTag status={ActivityStatus.Ended} label="Ended" />
                    </Swatch>
                    <Swatch label="active">
                        <ActivityStatusTag status={ActivityStatus.Active} label="Active" />
                    </Swatch>
                    <Swatch label="upcoming">
                        <ActivityStatusTag status={ActivityStatus.Upcoming} label="Upcoming" />
                    </Swatch>
                </>
            ),
            usage: `import { ActivityStatusTag } from '@dimensiondev/ui/ActivityStatus';

<ActivityStatusTag status={ActivityStatus.Active} label="Active" />`,
        },
        {
            slug: 'snapshot-status',
            title: 'Snapshot Status',
            description:
                'Live @dimensiondev/ui/SnapshotStatus — status pill for Snapshot proposals, styled per SnapshotState enum value. title is a required ReactNode prop; apps/web wraps this with the lingui-translated text.',
            render: (
                <>
                    <Swatch label="active">
                        <SnapshotStatus status={SnapshotState.Active} title="Active" />
                    </Swatch>
                    <Swatch label="pending">
                        <SnapshotStatus status={SnapshotState.Pending} title="Pending" />
                    </Swatch>
                    <Swatch label="rejected">
                        <SnapshotStatus status={SnapshotState.Rejected} title="Rejected" />
                    </Swatch>
                    <Swatch label="closed">
                        <SnapshotStatus status={SnapshotState.Closed} title="Closed" />
                    </Swatch>
                </>
            ),
            usage: `import { SnapshotStatus } from '@dimensiondev/ui/SnapshotStatus';

<SnapshotStatus status={SnapshotState.Active} title="Active" />`,
        },
        {
            slug: 'made-with-ai-tag',
            title: 'Made With AI Tag',
            description:
                'Live @dimensiondev/ui/MadeWithAITag — pill shown under AI-generated post content. children is a required prop; apps/web wraps this with the lingui-translated label.',
            render: <MadeWithAITag>Made with AI</MadeWithAITag>,
            usage: `import { MadeWithAITag } from '@dimensiondev/ui/MadeWithAITag';

<MadeWithAITag>Made with AI</MadeWithAITag>`,
        },
        {
            slug: 'collapsed-content',
            title: 'Collapsed Content',
            description:
                'Live @dimensiondev/ui/CollapsedContent — shown in place of a deleted or muted-author post. text is a required ReactNode prop; apps/web wraps this with the lingui-translated message picked by the authorMuted flag.',
            render: (
                <>
                    <Swatch label="deleted">
                        <CollapsedContent isQuote={false} text="Post has been deleted" />
                    </Swatch>
                    <Swatch label="author muted">
                        <CollapsedContent isQuote={false} authorMuted text="The author is muted by you." />
                    </Swatch>
                </>
            ),
            usage: `import { CollapsedContent } from '@dimensiondev/ui/CollapsedContent';

<CollapsedContent isQuote={false} text="Post has been deleted" />
<CollapsedContent isQuote={false} authorMuted text="The author is muted by you." />`,
        },
        {
            slug: 'no-available-wallet',
            title: 'No Available Wallet',
            description:
                'Live @dimensiondev/ui/NoAvailableWallet — empty state shown in the tips modal when no wallet is available. children is a required prop; apps/web wraps this with the lingui-translated message.',
            render: <NoAvailableWallet>Sorry, there is no wallet address available for tipping.</NoAvailableWallet>,
            usage: `import { NoAvailableWallet } from '@dimensiondev/ui/NoAvailableWallet';

<NoAvailableWallet>Sorry, there is no wallet address available for tipping.</NoAvailableWallet>`,
        },
        {
            slug: 'card-skeleton',
            title: 'Card Skeleton',
            description:
                'Live @dimensiondev/ui/CardSkeleton — generic loading placeholder for a title + card block (used by SuggestedChannels and SuggestedFollows). height is a required prop.',
            render: (
                <>
                    <Swatch label="height=160 (SuggestedChannels)">
                        <CardSkeleton height={160} />
                    </Swatch>
                    <Swatch label="height=247 (SuggestedFollows)">
                        <CardSkeleton height={247} />
                    </Swatch>
                </>
            ),
            usage: `import { CardSkeleton } from '@dimensiondev/ui/CardSkeleton';

<CardSkeleton height={160} />`,
        },
        {
            slug: 'advertisement-skeleton',
            title: 'Advertisement Skeleton',
            description:
                'Live @dimensiondev/ui/AdvertisementSkeleton — aspect-ratio placeholder shown while the sidebar ad slot loads.',
            render: (
                <div className="w-[346px]">
                    <AdvertisementSkeleton />
                </div>
            ),
            usage: `import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';

<AdvertisementSkeleton />`,
        },
        {
            slug: 'sport-event-detail-skeleton',
            title: 'Sport Event Detail Skeleton',
            description:
                'Live @dimensiondev/ui/SportEventDetailSkeleton — full-page loading placeholder for the Polymarket sport event detail route.',
            render: (
                <div className="max-h-96 w-full max-w-md overflow-hidden rounded-lg border border-line">
                    <SportEventDetailSkeleton />
                </div>
            ),
            usage: `import { SportEventDetailSkeleton } from '@dimensiondev/ui/SportEventDetailSkeleton';

<SportEventDetailSkeleton />`,
        },
        {
            slug: 'sport-recommendations-skeleton',
            title: 'Sport Recommendations Skeleton',
            description:
                'Live @dimensiondev/ui/SportRecommendationsSkeleton — loading placeholder for the sport event sidebar recommendations list.',
            render: (
                <div className="w-full max-w-sm">
                    <SportRecommendationsSkeleton />
                </div>
            ),
            usage: `import { SportRecommendationsSkeleton } from '@dimensiondev/ui/SportRecommendationsSkeleton';

<SportRecommendationsSkeleton />`,
        },
        {
            slug: 'calendar-card-skeleton',
            title: 'Calendar Card Skeleton',
            description:
                'Live @dimensiondev/ui/CalendarCardSkeleton — loading placeholder for the calendar events/news card, including its tab bar and date picker rows.',
            render: (
                <div className="max-h-96 w-full max-w-md overflow-hidden rounded-lg border border-line">
                    <CalendarCardSkeleton />
                </div>
            ),
            usage: `import { CalendarCardSkeleton } from '@dimensiondev/ui/CalendarCardSkeleton';

<CalendarCardSkeleton />`,
        },
        {
            slug: 'loading-base',
            title: 'Loading Base',
            description:
                'Live @dimensiondev/ui/LoadingBase — a bare spinning-ring SVG, the primitive other loading indicators are built from.',
            render: <LoadingBase width={24} height={24} className="text-main" />,
            usage: `import { LoadingBase } from '@dimensiondev/ui/LoadingBase';

<LoadingBase width={24} height={24} className="text-main" />`,
        },
    ],
};
