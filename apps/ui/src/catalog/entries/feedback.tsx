import '@dimensiondev/ui/FootballLoading.css';
import '@dimensiondev/ui/ThinkingIndicator.css';

import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';
import { CalendarCardSkeleton } from '@dimensiondev/ui/CalendarCardSkeleton';
import { CardSkeleton } from '@dimensiondev/ui/CardSkeleton';
import { CollapsedContent } from '@dimensiondev/ui/CollapsedContent';
import { FootballLoading } from '@dimensiondev/ui/FootballLoading';
import { Loading } from '@dimensiondev/ui/Loading';
import { LoadingBase } from '@dimensiondev/ui/LoadingBase';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoAvailableWallet } from '@dimensiondev/ui/NoAvailableWallet';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { ProtectedPostsMessage } from '@dimensiondev/ui/ProtectedPostsMessage';
import { SnackbarContent } from '@dimensiondev/ui/Snackbar';
import { SnackbarErrorMessage } from '@dimensiondev/ui/SnackbarErrorMessage';
import { SportEventDetailSkeleton } from '@dimensiondev/ui/SportEventDetailSkeleton';
import { SportRecommendationsSkeleton } from '@dimensiondev/ui/SportRecommendationsSkeleton';
import { ThinkingIndicator } from '@dimensiondev/ui/ThinkingIndicator';

import type { CatalogCategory } from '#/catalog/types.js';
import { ChatToastDemo } from '#/components/catalog/feedback/ChatToastDemo.js';
import { ElementAnchorDemo } from '#/components/catalog/feedback/ElementAnchorDemo.js';
import { EmptyDemo } from '#/components/catalog/feedback/EmptyDemo.js';
import { ErrorBoundaryDemo } from '#/components/catalog/feedback/ErrorBoundaryDemo.js';
import { NotFoundDemo } from '#/components/catalog/feedback/NotFoundDemo.js';
import { SilentErrorBoundaryDemo } from '#/components/catalog/feedback/SilentErrorBoundaryDemo.js';
import { SnackbarDemo } from '#/components/catalog/feedback/SnackbarDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const feedbackCategory: CatalogCategory = {
    slug: 'feedback',
    label: 'Feedback',
    description: 'Loading states, snackbars, and empty states.',
    entries: [
        {
            slug: 'loading',
            title: 'Loading',
            description:
                'Live @dimensiondev/ui/LoadingIcon, Loading, and FootballLoading — the loading-indicator family, from bare spinner to full panel to FIFA-branded variant. All build on LoadingBase.',
            examples: [
                {
                    label: 'LoadingIcon',
                    description: 'A bare spinner, sized via the size prop.',
                    render: (
                        <>
                            <Swatch label="small">
                                <LoadingIcon size={16} />
                            </Swatch>
                            <Swatch label="default (24px)">
                                <LoadingIcon />
                            </Swatch>
                        </>
                    ),
                    usage: `import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';

<LoadingIcon size={16} />
<LoadingIcon />`,
                },
                {
                    label: 'Loading',
                    description: 'A bordered panel wrapping LoadingIcon, for a card/section loading state.',
                    render: <Loading className="h-24 w-40 rounded-xl border border-line" minHeight="auto" />,
                    usage: `import { Loading } from '@dimensiondev/ui/Loading';

<Loading className="h-24 w-40 rounded-xl border border-line" minHeight="auto" />`,
                },
                {
                    label: 'FootballLoading',
                    description: 'FIFA-branded loading indicator, used on World Cup surfaces.',
                    render: <FootballLoading minHeight="auto" size={40} />,
                    usage: `import { FootballLoading } from '@dimensiondev/ui/FootballLoading';
import '@dimensiondev/ui/FootballLoading.css';

<FootballLoading minHeight="auto" size={40} />`,
                },
            ],
        },
        {
            slug: 'element-anchor',
            title: 'Element Anchor',
            description:
                'Live @dimensiondev/ui/ElementAnchor — invisible intersection-observer trigger (rootMargin: 200px) used for infinite-scroll "load more" pagination.',
            examples: [
                {
                    render: <ElementAnchorDemo />,
                    usage: `import { ElementAnchor } from '@dimensiondev/ui/ElementAnchor';

<ElementAnchor callback={() => fetchNextPage()}>
  {isFetchingNextPage ? <Loading /> : null}
</ElementAnchor>`,
                },
            ],
        },
        {
            slug: 'snackbar',
            title: 'Snackbar',
            description:
                'Live @dimensiondev/ui/Snackbar — SnackbarContent variants plus enqueue triggers via SnackbarProvider.',
            examples: [
                {
                    render: <SnackbarDemo />,
                    usage: `import { SnackbarContent, SnackbarProvider, useSnackbar } from '@dimensiondev/ui/Snackbar';

<SnackbarProvider maxSnack={3} autoHideDuration={3000} anchorOrigin={{ vertical: 'top', horizontal: 'right' }} classes={{}}>
  <EnqueueButton />
</SnackbarProvider>

<SnackbarContent variant="success">Changes saved</SnackbarContent>`,
                },
            ],
        },
        {
            slug: 'snackbar-error-message',
            title: 'Snackbar Error Message',
            description:
                'Live @dimensiondev/ui/SnackbarErrorMessage — a bold title plus message body used as SnackbarContent children for structured error toasts (invalid signer, insufficient funds, user canceled). Render it inside SnackbarContent variant="error" to match production.',
            examples: [
                {
                    render: (
                        <SnackbarContent variant="error">
                            <SnackbarErrorMessage
                                title="Invalid signer key"
                                message="The signer is not authorized to perform the requested operation. Please approve again."
                            />
                        </SnackbarContent>
                    ),
                    usage: `import { SnackbarContent } from '@dimensiondev/ui/Snackbar';
import { SnackbarErrorMessage } from '@dimensiondev/ui/SnackbarErrorMessage';

<SnackbarContent variant="error">
  <SnackbarErrorMessage
    title="Invalid signer key"
    message="The signer is not authorized to perform the requested operation. Please approve again."
  />
</SnackbarContent>`,
                },
            ],
        },
        {
            slug: 'no-results-fallback',
            title: 'No Results Fallback',
            description: 'Live @dimensiondev/ui/NoResultsFallback component.',
            examples: [
                {
                    render: <NoResultsFallback message="There is no data available for display." />,
                    usage: `import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';

<NoResultsFallback message="There is no data available for display." />`,
                },
            ],
        },
        {
            slug: 'empty',
            title: 'Empty (Search)',
            description:
                'Live @dimensiondev/ui/Empty — search-results empty state. Title ("No results for …") and the default message ("Try searching for something else.") are built in via <Trans>; the optional message prop overrides the default (e.g. an invalid-query hint).',
            examples: [
                {
                    render: <EmptyDemo />,
                    usage: `import { Empty } from '@dimensiondev/ui/Empty';
import { Trans } from '@lingui/react/macro';

<Empty
  keyword={searchKeyword}
  message={invalidQuery ? <Trans>Please enter at least 2 characters.</Trans> : undefined}
/>`,
                },
            ],
        },
        {
            slug: 'protected-posts-message',
            title: 'Protected Posts Message',
            description:
                "Live @dimensiondev/ui/ProtectedPostsMessage — empty state shown in place of a protected profile's post list, with the fixed title/message text built in via <Trans>.",
            examples: [
                {
                    render: <ProtectedPostsMessage />,
                    usage: `import { ProtectedPostsMessage } from '@dimensiondev/ui/ProtectedPostsMessage';

<ProtectedPostsMessage />`,
                },
            ],
        },
        {
            slug: 'error-boundary',
            title: 'Error Boundary',
            description:
                'Live @dimensiondev/ui/ErrorBoundary — a class-based error boundary with @dimensiondev/exception-tracker reporting and chunk-load-error auto-recovery baked in. renderCrash is a required render prop (no default crash UI); shouldRethrow lets a caller escalate specific errors past this boundary instead of showing the crash UI. apps/web wraps this with FireflyUnauthorizedError as shouldRethrow and its own CrashUI (dev-panel copy-report button, useDeveloperSettingsStore) in components/ErrorBoundary/index.tsx. Click "Crash it" below (auto-report disabled for this demo).',
            examples: [
                {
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
            ],
        },
        {
            slug: 'silent-error-boundary',
            title: 'Silent Error Boundary',
            description:
                'Live @dimensiondev/ui/SilentErrorBoundary — wraps ErrorBoundary with renderCrash always returning null. For overlay/utility trees mounted as siblings of a page\'s main content (modals, notification listeners, background widgets), where a crash — most often a stale chunk failing to load — must fail closed instead of surfacing a crash card in place of the whole page. Errors are still reported and chunk errors still get their one-shot auto-reload; shouldRethrow still escalates specific errors (e.g. an unauthorized-session error) past this boundary. Click "Crash it" below — the boundary unmounts silently, no crash UI.',
            examples: [
                {
                    render: <SilentErrorBoundaryDemo />,
                    usage: `import { SilentErrorBoundary } from '@dimensiondev/ui/SilentErrorBoundary';

<SilentErrorBoundary shouldRethrow={(error) => MyAppSpecificError.is(error)}>
  <Modals />
</SilentErrorBoundary>`,
                },
            ],
        },
        {
            slug: 'not-found',
            title: 'Not Found',
            description:
                'Live @dimensiondev/ui/NotFound — ghost-icon empty state with an optional sticky back-header slot and an optional "search instead" link. Decoupled from the app\'s Comeback/Link/resolveSearchUrl via header/search.href/LinkComponent props; apps/web\'s wrapper (components/NotFound.tsx) supplies all three with the original text/backText/search prop shape unchanged, so all 13 existing call sites needed zero changes.',
            examples: [
                {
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
        },
        {
            slug: 'collapsed-content',
            title: 'Collapsed Content',
            description:
                'Live @dimensiondev/ui/CollapsedContent — shown in place of a deleted or muted-author post; the message is built in via <Trans>, picked by the authorMuted flag.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="deleted">
                                <CollapsedContent isQuote={false} />
                            </Swatch>
                            <Swatch label="author muted">
                                <CollapsedContent isQuote={false} authorMuted />
                            </Swatch>
                        </>
                    ),
                    usage: `import { CollapsedContent } from '@dimensiondev/ui/CollapsedContent';

<CollapsedContent isQuote={false} />
<CollapsedContent isQuote={false} authorMuted />`,
                },
            ],
        },
        {
            slug: 'no-available-wallet',
            title: 'No Available Wallet',
            description:
                'Live @dimensiondev/ui/NoAvailableWallet — empty state shown in the tips modal when no wallet is available.',
            examples: [
                {
                    render: <NoAvailableWallet />,
                    usage: `import { NoAvailableWallet } from '@dimensiondev/ui/NoAvailableWallet';

<NoAvailableWallet />`,
                },
            ],
        },
        {
            slug: 'card-skeleton',
            title: 'Card Skeleton',
            description:
                'Live @dimensiondev/ui/CardSkeleton — generic loading placeholder for a title + card block (used by SuggestedChannels and SuggestedFollows). height is a required prop.',
            examples: [
                {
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
            ],
        },
        {
            slug: 'advertisement-skeleton',
            title: 'Advertisement Skeleton',
            description:
                'Live @dimensiondev/ui/AdvertisementSkeleton — aspect-ratio placeholder shown while the sidebar ad slot loads.',
            examples: [
                {
                    render: (
                        <div className="w-[346px]">
                            <AdvertisementSkeleton />
                        </div>
                    ),
                    usage: `import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';

<AdvertisementSkeleton />`,
                },
            ],
        },
        {
            slug: 'sport-event-detail-skeleton',
            title: 'Sport Event Detail Skeleton',
            description:
                'Live @dimensiondev/ui/SportEventDetailSkeleton — full-page loading placeholder for the Polymarket sport event detail route.',
            examples: [
                {
                    render: (
                        <div className="max-h-96 w-full max-w-md overflow-hidden rounded-lg border border-line">
                            <SportEventDetailSkeleton />
                        </div>
                    ),
                    usage: `import { SportEventDetailSkeleton } from '@dimensiondev/ui/SportEventDetailSkeleton';

<SportEventDetailSkeleton />`,
                },
            ],
        },
        {
            slug: 'sport-recommendations-skeleton',
            title: 'Sport Recommendations Skeleton',
            description:
                'Live @dimensiondev/ui/SportRecommendationsSkeleton — loading placeholder for the sport event sidebar recommendations list.',
            examples: [
                {
                    render: (
                        <div className="w-full max-w-sm">
                            <SportRecommendationsSkeleton />
                        </div>
                    ),
                    usage: `import { SportRecommendationsSkeleton } from '@dimensiondev/ui/SportRecommendationsSkeleton';

<SportRecommendationsSkeleton />`,
                },
            ],
        },
        {
            slug: 'calendar-card-skeleton',
            title: 'Calendar Card Skeleton',
            description:
                'Live @dimensiondev/ui/CalendarCardSkeleton — loading placeholder for the calendar events/news card, including its tab bar and date picker rows.',
            examples: [
                {
                    render: (
                        <div className="max-h-96 w-full max-w-md overflow-hidden rounded-lg border border-line">
                            <CalendarCardSkeleton />
                        </div>
                    ),
                    usage: `import { CalendarCardSkeleton } from '@dimensiondev/ui/CalendarCardSkeleton';

<CalendarCardSkeleton />`,
                },
            ],
        },
        {
            slug: 'loading-base',
            title: 'Loading Base',
            description:
                'Live @dimensiondev/ui/LoadingBase — a bare spinning-ring SVG, the primitive other loading indicators are built from.',
            examples: [
                {
                    render: <LoadingBase width={24} height={24} className="text-main" />,
                    usage: `import { LoadingBase } from '@dimensiondev/ui/LoadingBase';

<LoadingBase width={24} height={24} className="text-main" />`,
                },
            ],
        },
        {
            slug: 'thinking-indicator',
            title: 'Thinking Indicator',
            description:
                'Live @dimensiondev/ui/ThinkingIndicator — a breathing dot shown while the chat assistant is generating a reply.',
            examples: [
                {
                    render: (
                        <Swatch label="default">
                            <ThinkingIndicator />
                        </Swatch>
                    ),
                    usage: `import { ThinkingIndicator } from '@dimensiondev/ui/ThinkingIndicator';
import '@dimensiondev/ui/ThinkingIndicator.css';

<ThinkingIndicator />`,
                },
            ],
        },
        {
            slug: 'chat-toast',
            title: 'Chat Toast',
            description:
                'Live @dimensiondev/ui/ChatToast — inline success/info/error toast for the chat composer, with a dismiss control.',
            examples: [
                {
                    render: <ChatToastDemo />,
                    usage: `import { ChatToast } from '@dimensiondev/ui/ChatToast';

<ChatToast
  type="success"
  message="Session compacted."
  dismissLabel="Dismiss"
  onClose={() => setToast(null)}
/>`,
                },
            ],
        },
    ],
};
