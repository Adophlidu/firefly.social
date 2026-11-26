'use client';

import type { LoginFallbackSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { FeedSkeleton } from '@dimensiondev/ui/FeedSkeleton';
import {
    type InfiniteQueryResultLike,
    ListInPage as GenericListInPage,
    type ListInPageProps as GenericListInPageProps,
} from '@dimensiondev/ui/ListInPage';
import type { StateSnapshot } from 'react-virtuoso';

import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { FeedLinkPrefetchContext } from '#/contexts/FeedLinkPrefetchContext.js';
import { developerListFixturesEnabled } from '#/helpers/isProductionDeployment.js';
import { narrowToSocialSource } from '#/helpers/narrowToSocialSource.js';
import { useForcedListQueryResult } from '#/hooks/useForcedListQueryResult.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useIsSignedIn } from '#/hooks/useIsSignedIn.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

export interface ListInPageProps<T = unknown, C = unknown> extends Omit<
    GenericListInPageProps<T, C>,
    'queryResult' | 'loginFallback' | 'noResultsMessage' | 'restoreStateFrom' | 'onScrollStateSnapshot'
> {
    queryResult: InfiniteQueryResultLike<T>;
    loginRequired?: boolean;
    source: Source;
}

const FEED_SOURCES: Source[] = [
    Source.Farcaster,
    Source.Lens,
    Source.Twitter,
    Source.Bsky,
    Source.Posts,
    Source.Prediction,
    Source.Activities,
];

export function ListInPage<T = unknown, C = unknown>(props: ListInPageProps<T, C>) {
    // Production builds fold this to false, so the fixture hook never mounts.
    if (!developerListFixturesEnabled) return <ListInPageContent {...props} />;
    return <ListInPageWithFixture {...props} />;
}

function ListInPageWithFixture<T = unknown, C = unknown>(props: ListInPageProps<T, C>) {
    const queryResult = useForcedListQueryResult(props.queryResult);
    return <ListInPageContent {...props} queryResult={queryResult} />;
}

function ListInPageContent<T = unknown, C = unknown>({
    queryResult,
    loginRequired = false,
    VirtualListProps,
    source,
    ...rest
}: ListInPageProps<T, C>) {
    // Feeds of post-shaped rows load behind a skeleton of those rows; other lists keep the spinner.
    const isFeed = FEED_SOURCES.includes(source);

    const isNotSocialSource = [
        Source.Article,
        Source.DAOs,
        Source.Posts,
        Source.Tokens,
        Source.Notifications,
        Source.Prediction,
    ].includes(source);

    const { virtuosoState, setVirtuosoState } = useGlobalState();
    const currentSocialSource = narrowToSocialSource(source);
    const isLoginSocial = useIsLogin(currentSocialSource);
    // Firefly-backed lists only need a Firefly session (email users may have no social profile).
    const isSignedIn = useIsSignedIn();
    const isLogin = isNotSocialSource ? isSignedIn : isLoginSocial;

    const listKey = VirtualListProps?.listKey;

    return (
        <FeedLinkPrefetchContext.Provider value>
            <GenericListInPage
                {...rest}
                queryResult={queryResult}
                VirtualListProps={VirtualListProps}
                loadingFallback={rest.loadingFallback ?? (isFeed ? <FeedSkeleton /> : undefined)}
                loginFallback={
                    loginRequired && !isLogin ? (
                        <NotLoginFallback
                            source={isNotSocialSource ? (source as LoginFallbackSource) : currentSocialSource}
                        />
                    ) : undefined
                }
                restoreStateFrom={listKey ? virtuosoState.cached[listKey] : undefined}
                onScrollStateSnapshot={
                    listKey ? (snapshot: StateSnapshot) => setVirtuosoState('temporary', listKey, snapshot) : undefined
                }
            />
        </FeedLinkPrefetchContext.Provider>
    );
}
