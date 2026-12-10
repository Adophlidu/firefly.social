import '@dimensiondev/ui/FootballLoading.css';

import ProtectedIcon from '@dimensiondev/assets/protected.svg';
import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { WarningTriangleIcon } from '@dimensiondev/icons/WarningTriangleIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@dimensiondev/ui/Alert';
import { CardSkeleton } from '@dimensiondev/ui/CardSkeleton';
import { CollapsedContent } from '@dimensiondev/ui/CollapsedContent';
import { FeedSkeleton } from '@dimensiondev/ui/FeedSkeleton';
import { FootballLoading } from '@dimensiondev/ui/FootballLoading';
import { Loading } from '@dimensiondev/ui/Loading';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { ProtectedPostsDescription, ProtectedPostsMessage } from '@dimensiondev/ui/ProtectedPostsMessage';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { SnackbarContent } from '@dimensiondev/ui/Snackbar';
import { SnackbarErrorMessage } from '@dimensiondev/ui/SnackbarErrorMessage';

import type { CatalogCategory } from '#/catalog/types.js';
import { AlertDemo } from '#/components/catalog/foundation/feedback/AlertDemo.js';
import { ElementAnchorDemo } from '#/components/catalog/foundation/feedback/ElementAnchorDemo.js';
import { ErrorBoundaryDemo } from '#/components/catalog/foundation/feedback/ErrorBoundaryDemo.js';
import { LoadErrorFallbackDemo } from '#/components/catalog/foundation/feedback/LoadErrorFallbackDemo.js';
import { NotFoundDemo } from '#/components/catalog/foundation/feedback/NotFoundDemo.js';
import { NotLoginFallbackDemo } from '#/components/catalog/foundation/feedback/NotLoginFallbackDemo.js';
import { SilentErrorBoundaryDemo } from '#/components/catalog/foundation/feedback/SilentErrorBoundaryDemo.js';
import { SnackbarDemo } from '#/components/catalog/foundation/feedback/SnackbarDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const feedbackCategory: CatalogCategory = {
    slug: 'feedback',
    section: 'foundation',
    label: 'Feedback',
    description: 'Loading states, snackbars, empty states, error boundaries, and skeletons.',
    entries: [
        {
            slug: 'loading',
            title: 'Loading',
            description:
                'Live @dimensiondev/ui/LoadingIcon, Loading, and FootballLoading — the loading-indicator family, from bare spinner to full panel to FIFA-branded variant. The rules (spinner vs skeleton, which size where) are on /ui/feedback/loading#guidelines.',
            examples: [
                {
                    label: 'LoadingIcon',
                    description:
                        'A bare spinner on a four-step scale. sm: inline text and buttons. md: list rows and inputs. lg (default): cards and sections. xl: full pages. A number is only for a spinner that must fill a fixed slot, such as an avatar overlay.',
                    render: (
                        <>
                            <Swatch label="sm · 16px">
                                <LoadingIcon size="sm" />
                            </Swatch>
                            <Swatch label="md · 20px">
                                <LoadingIcon size="md" />
                            </Swatch>
                            <Swatch label="lg · 24px (default)">
                                <LoadingIcon />
                            </Swatch>
                            <Swatch label="xl · 32px">
                                <LoadingIcon size="xl" />
                            </Swatch>
                        </>
                    ),
                    usage: `import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';

<LoadingIcon size="sm" /> // in a button
<LoadingIcon size="md" /> // in a list row
<LoadingIcon />           // in a card or section
<LoadingIcon size="xl" /> // full page`,
                },
                {
                    label: 'Loading',
                    description: 'A bordered panel wrapping LoadingIcon, for a card/section loading state.',
                    render: <Loading className="h-24 w-40 rounded-xl border border-secondaryLine" minHeight="auto" />,
                    usage: `import { Loading } from '@dimensiondev/ui/Loading';

<Loading className="h-24 w-40 rounded-xl border border-secondaryLine" minHeight="auto" />`,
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
            slug: 'alert',
            title: 'Alert',
            description:
                'Live @dimensiondev/ui/Alert, after shadcn\'s Alert: a bordered callout in the page flow for account notices such as a missing email or a stale X session. Compose an optional leading icon, AlertTitle and/or AlertDescription, an optional AlertAction on the right (or on its own row with placement="bottom"), and an optional AlertDismiss close button pinned to the top-right corner. For transient feedback use a snackbar instead.',
            examples: [
                {
                    label: 'Default',
                    description: 'Neutral surface. Use it for reminders and other notices that are not urgent.',
                    render: <AlertDemo />,
                    usage: `import { Alert, AlertAction, AlertDescription, AlertDismiss, AlertTitle } from '@dimensiondev/ui/Alert';

<Alert>
  <InfoCircleIcon />
  <AlertTitle>Heads up</AlertTitle>
  <AlertDescription>You can add an email address later from Settings.</AlertDescription>
</Alert>

<Alert>
  <MailIcon />
  <AlertTitle>Secure your account</AlertTitle>
  <AlertDescription>Add an email address to secure your account…</AlertDescription>
  <AlertAction>
    <ActionButton size="sm">Add email</ActionButton>
  </AlertAction>
  <AlertDismiss label="Dismiss" onClick={dismiss} />
</Alert>`,
                },
                {
                    label: 'Actions on their own row',
                    description:
                        'AlertAction placement="bottom": title, description and buttons stack in three rows at every width. Use it for a pair of buttons or a description longer than a line, so the text is not squeezed into a narrow column.',
                    render: (
                        <div className="flex w-full max-w-xl flex-col gap-3">
                            <Alert>
                                <MailIcon />
                                <AlertTitle>Secure your account</AlertTitle>
                                <AlertDescription>
                                    Add an email address to secure your account and receive important notifications.
                                </AlertDescription>
                                <AlertAction placement="bottom">
                                    <ActionButton size="sm">Add email</ActionButton>
                                    <ActionButton size="sm" variant="secondary">
                                        Skip
                                    </ActionButton>
                                </AlertAction>
                            </Alert>
                        </div>
                    ),
                    usage: `<Alert>
  <MailIcon />
  <AlertTitle>Secure your account</AlertTitle>
  <AlertDescription>Add an email address to secure your account and receive important notifications.</AlertDescription>
  <AlertAction placement="bottom">
    <ActionButton size="sm">Add email</ActionButton>
    <ActionButton size="sm" variant="secondary">Skip</ActionButton>
  </AlertAction>
</Alert>`,
                },
                {
                    label: 'Warn and danger',
                    description:
                        'A faint tinted surface; only the icon and the title take the tone, so the notice stays calm. warn: something the user should act on soon. danger: something already broken.',
                    render: (
                        <div className="flex w-full max-w-xl flex-col gap-3">
                            <Alert variant="warn">
                                <WarningTriangleIcon />
                                <AlertTitle>Your X session needs to be refreshed</AlertTitle>
                                <AlertDescription>
                                    Please <a href="#alert">reconnect</a> again before Aug 15.
                                </AlertDescription>
                            </Alert>
                            <Alert variant="danger">
                                <AlertCircleIcon />
                                <AlertTitle>Payment failed</AlertTitle>
                                <AlertDescription>Check your balance and try again.</AlertDescription>
                            </Alert>
                        </div>
                    ),
                    usage: `<Alert variant="warn">
  <WarningTriangleIcon />
  <AlertTitle>Your X session needs to be refreshed</AlertTitle>
  <AlertDescription>Please <a href="…">reconnect</a> again before Aug 15.</AlertDescription>
</Alert>

<Alert variant="danger">
  <AlertCircleIcon />
  <AlertTitle>Payment failed</AlertTitle>
  <AlertDescription>Check your balance and try again.</AlertDescription>
</Alert>`,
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
                'Live @dimensiondev/ui/Snackbar — one neutral surface for every variant, told apart by the icon (only error is tinted). SnackbarContent variants, a description line, LinkActionSnackbar, plus enqueue triggers via SnackbarProvider. Rules: /ui/feedback/snackbar#guidelines.',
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
    ],
    groups: [
        {
            slug: 'empty-states',
            label: 'Empty States',
            entries: [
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
                    slug: 'no-results-fallback',
                    title: 'No Results Fallback',
                    description:
                        'Live @dimensiondev/ui/NoResultsFallback — the one empty state for a list or panel: illustration, message, optional description and action. The rules are on /ui/feedback/no-results-fallback#guidelines.',
                    examples: [
                        {
                            label: 'Default',
                            render: <NoResultsFallback message="Nothing here" />,
                            usage: `import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';

<NoResultsFallback message="Nothing here" />`,
                        },
                        {
                            label: 'Medium',
                            description: 'size="md" inside modals, drawers, pickers and fixed-height panels.',
                            render: <NoResultsFallback size="md" message="No tokens found" />,
                            usage: `<NoResultsFallback size="md" message="No tokens found" />`,
                        },
                        {
                            label: 'Icon',
                            description: 'icon puts a glyph in a round badge instead of the illustration.',
                            render: <NoResultsFallback size="md" icon={<ArchiveIcon />} message="No archived chats" />,
                            usage: `import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';
import { MailIcon } from '@dimensiondev/icons/MailIcon';

<NoResultsFallback size="md" icon={<ArchiveIcon />} message="No archived chats" />`,
                        },
                        {
                            label: 'Text only',
                            description: 'size="sm" has no illustration by default, for small cards and inline panels.',
                            render: <NoResultsFallback size="sm" message="No closed positions" />,
                            usage: `<NoResultsFallback size="sm" message="No closed positions" />`,
                        },
                        {
                            label: 'With description and action',
                            description:
                                'description is text-xs under a larger message; action takes one ActionButton.',
                            render: (
                                <NoResultsFallback
                                    size="sm"
                                    message="No open orders"
                                    description="Orders you place show up here."
                                    action={<ActionButton size="sm">Explore markets</ActionButton>}
                                />
                            ),
                            usage: `import { ActionButton } from '@dimensiondev/ui/ActionButton';

<NoResultsFallback
  size="sm"
  message="No open orders"
  description="Orders you place show up here."
  action={<ActionButton size="sm">Explore markets</ActionButton>}
/>`,
                        },
                    ],
                },
                {
                    slug: 'load-error-fallback',
                    title: 'Load Error Fallback',
                    description:
                        'Live @dimensiondev/ui/LoadErrorFallback — the one placeholder for a list, panel or page whose request failed: the page-error illustration, message, optional description and a Retry button. Same sizes, spacing and fill as NoResultsFallback. ListInPage and GridListInPage render it when queryResult.isError is set and the list is empty. The rules are on /ui/feedback/no-results-fallback#guidelines.',
                    examples: [
                        {
                            label: 'Default',
                            render: <LoadErrorFallbackDemo />,
                            usage: `
<LoadErrorFallback onRetry={() => void query.refetch()} />`,
                        },
                        {
                            label: 'Medium, with a specific message',
                            description: 'size="md" inside modals, drawers, settings panels and pickers.',
                            render: (
                                <LoadErrorFallbackDemo
                                    size="md"
                                    message="Failed to load memories"
                                    description="Check your connection and try again."
                                />
                            ),
                            usage: `<LoadErrorFallback
  size="md"
  message={<Trans>Failed to load memories</Trans>}
  description={<Trans>Check your connection and try again.</Trans>}
  onRetry={() => void memories.refetch()}
/>`,
                        },
                        {
                            label: 'Small',
                            description: 'size="sm" drops the illustration, for cards, charts and order books.',
                            render: <LoadErrorFallbackDemo size="sm" message="Failed to load holders" />,
                            usage: `<LoadErrorFallback size="sm" message={<Trans>Failed to load holders</Trans>} onRetry={() => void refetch()} />`,
                        },
                        {
                            label: 'Retrying',
                            description: 'retrying puts the button in its loading state while the refetch runs.',
                            render: <LoadErrorFallbackDemo size="md" retrying />,
                            usage: `<LoadErrorFallback size="md" retrying={query.isFetching} onRetry={() => void query.refetch()} />`,
                        },
                    ],
                },
                {
                    slug: 'not-login-fallback',
                    title: 'Not Login Fallback',
                    description:
                        'Live @dimensiondev/ui/NotLoginFallback — full-height "connect your account to use this feature" empty state, keyed by LoginFallbackSource. Copy and button label vary by source (social / X / wallet / non-social product surfaces); connecting disables the button and shows "Connecting…". Decoupled from the app\'s useAsyncStatus / openWalletConnectModal / Signup redirect via connecting + onAction props; apps/web\'s wrapper (components/NotLoginFallback.tsx) supplies both and keeps the original { source, message } prop shape, so all 16 call sites needed zero changes.',
                    examples: [
                        {
                            render: <NotLoginFallbackDemo />,
                            usage: `import { NotLoginFallback } from '@dimensiondev/ui/NotLoginFallback';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';

<NotLoginFallback
  source={source}
  sourceName={resolveSourceName(source)}
  connecting={source === Source.Twitter && isConnecting}
  onAction={() => {
    if (source === Source.Wallet) return openWalletConnectModal();
    bom.location.href = PageRoute.Signup;
  }}
/>`,
                        },
                    ],
                },
                {
                    slug: 'protected-posts-message',
                    title: 'Protected Posts Message',
                    description:
                        "Live @dimensiondev/ui/ProtectedPostsMessage — message and description of the NoResultsFallback shown in place of a protected profile's post list.",
                    examples: [
                        {
                            render: (
                                <NoResultsFallback
                                    illustration={ProtectedIcon}
                                    message={<ProtectedPostsMessage />}
                                    description={<ProtectedPostsDescription />}
                                />
                            ),
                            usage: `import ProtectedIcon from '@dimensiondev/assets/protected.svg';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { ProtectedPostsDescription, ProtectedPostsMessage } from '@dimensiondev/ui/ProtectedPostsMessage';

<NoResultsFallback
  illustration={ProtectedIcon}
  message={<ProtectedPostsMessage />}
  description={<ProtectedPostsDescription />}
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
            ],
        },
        {
            slug: 'error-boundaries',
            label: 'Error Boundaries',
            entries: [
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
            ],
        },
        {
            slug: 'skeletons',
            label: 'Skeletons',
            entries: [
                {
                    slug: 'skeleton',
                    title: 'Skeleton',
                    description:
                        'Live @dimensiondev/ui/Skeleton — one pulsing block on the skeleton fill (#ececef light, 14% white dark), visible on both primaryBottom and bg surfaces. Compose placeholders from it, or use bg-skeleton animate-pulse directly. Pass isLoading to swap in the real content when it arrives. Rules: /ui/feedback/skeleton#guidelines.',
                    examples: [
                        {
                            render: (
                                <div className="flex w-72 items-center gap-3">
                                    <Skeleton className="size-10 shrink-0 rounded-full" />
                                    <div className="flex flex-1 flex-col gap-2">
                                        <Skeleton className="h-4 w-3/4" />
                                        <Skeleton className="h-4 w-1/2" />
                                    </div>
                                </div>
                            ),
                            usage: `import { Skeleton } from '@dimensiondev/ui/Skeleton';

<Skeleton className="size-10 rounded-full" />
<Skeleton isLoading={isLoading} className="h-4 w-24">
  {value}
</Skeleton>`,
                        },
                    ],
                },
                {
                    slug: 'feed-skeleton',
                    title: 'Feed Skeleton',
                    description:
                        "Live @dimensiondev/ui/FeedSkeleton — the first load of a feed: rows shaped like a post (40px avatar, name and handle, three text lines, the six-dot action row) on the skeleton fill. A feed's layout is known, so it loads behind this instead of a spinner (/ui/feedback/loading#guidelines). apps/web ListInPage uses it for the post, prediction and activity feeds, and FollowingFeedSkeleton renders it.",
                    examples: [
                        {
                            render: (
                                <div className="w-full max-w-[375px]">
                                    <FeedSkeleton rows={2} />
                                </div>
                            ),
                            usage: `import { FeedSkeleton } from '@dimensiondev/ui/FeedSkeleton';

<ListInPage loadingFallback={<FeedSkeleton />} {...props} />`,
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
            ],
        },
    ],
};
