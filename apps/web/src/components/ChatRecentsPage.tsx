'use client';

import { useRouter } from '@bprogress/next';
import ChatHistoryEmptyIcon from '@dimensiondev/assets/chat-history-empty.svg';
import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { ElementAnchor } from '@dimensiondev/ui/ElementAnchor';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { SearchInput } from '@dimensiondev/ui/SearchInput';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { formatRelativeTime } from '@dimensiondev/utils/formatRelativeTime';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, useState } from 'react';

import { useArchivedChatSessions, useChatSessions, useChatShares } from '#/hooks/useChatSessions.js';

type RecentsTab = 'active' | 'shared' | 'archived';

interface RecentsRow {
    key: string;
    sessionId: string;
    title: string | null;
    time: string;
}

interface RecentsListProps {
    rows: RecentsRow[] | undefined;
    error: boolean;
    onRetry: () => void;
    query: string;
    empty: ReactNode;
    hasMore?: boolean;
    isLoadingMore?: boolean;
    onLoadMore?: () => void;
    onSelect: (sessionId: string) => void;
}

const RecentsList = memo(function RecentsList({
    rows,
    error,
    onRetry,
    query,
    empty,
    hasMore = false,
    isLoadingMore = false,
    onLoadMore,
    onSelect,
}: RecentsListProps) {
    const { t, i18n } = useLingui();

    if (rows === undefined && error) {
        return (
            <div className="flex flex-col items-center justify-center gap-4 py-16">
                <AlertCircleIcon width={40} height={40} className="text-third" />
                <p className="text-sm font-semibold text-third">
                    <Trans>Failed to load history.</Trans>
                </p>
                <ActionButton size="sm" variant="secondary" onClick={onRetry}>
                    <Trans>Retry</Trans>
                </ActionButton>
            </div>
        );
    }

    if (rows === undefined) {
        return (
            <div className="flex items-center justify-center py-16">
                <LoadingIcon size="lg" className="text-second" />
            </div>
        );
    }

    // Titles are filtered here: the sessions API has no search, so matches come from loaded pages.
    const needle = query.trim().toLocaleLowerCase();
    const visible = needle
        ? rows.filter((row) => (row.title ?? t`New conversation`).toLocaleLowerCase().includes(needle))
        : rows;

    return (
        <>
            {visible.length === 0 && !hasMore ? (
                needle ? (
                    <NoResultsFallback
                        size="md"
                        illustration={ChatHistoryEmptyIcon}
                        message={t`No chats match your search.`}
                    />
                ) : (
                    empty
                )
            ) : (
                <ul className="flex flex-col">
                    {visible.map((row) => (
                        <li key={row.key}>
                            <button
                                type="button"
                                className="hover:bg-lightBg/50 flex w-full items-center gap-4 border-b border-line py-4 text-left transition-colors md:px-2"
                                onClick={() => onSelect(row.sessionId)}
                            >
                                <span className="min-w-0 flex-1 truncate text-medium text-main">
                                    {row.title ?? t`New conversation`}
                                </span>
                                <span className="shrink-0 text-sm text-second">
                                    {formatRelativeTime(row.time, { locale: i18n.locale })}
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {hasMore && onLoadMore ? (
                // Remounted per loaded page so a filtered list shorter than the viewport keeps paging.
                <ElementAnchor
                    key={rows.length}
                    className="h-12"
                    callback={() => {
                        if (!isLoadingMore) onLoadMore();
                    }}
                >
                    {isLoadingMore ? <LoadingIcon size="sm" className="text-second" /> : null}
                </ElementAnchor>
            ) : null}
        </>
    );
});

/** `/chat/recents`: every chat thread, split into active, shared and archived, with a title search. */
export const ChatRecentsPage = memo(function ChatRecentsPage() {
    const { t } = useLingui();
    const router = useRouter();
    const [tab, setTab] = useState<RecentsTab>('active');
    const [searching, setSearching] = useState(false);
    const [query, setQuery] = useState('');

    const active = useChatSessions(tab === 'active');
    const archived = useArchivedChatSessions(tab === 'archived');
    const shares = useChatShares(tab === 'shared');

    const openSession = (sessionId: string) => router.push(`/chat/${sessionId}`);

    const closeSearch = () => {
        setSearching(false);
        setQuery('');
    };

    const empty = (message: string) => (
        <NoResultsFallback size="md" illustration={ChatHistoryEmptyIcon} message={message} />
    );

    return (
        <div className="flex h-dvh w-full flex-col bg-primaryBottom text-left md:border-r md:border-line">
            <div className="flex w-full shrink-0 flex-col px-4 md:px-8">
                <header className="flex items-center gap-2 py-6 md:py-10">
                    <IconButton
                        icon={ArrowLeftIcon}
                        label={t`Back to chat`}
                        className="text-main"
                        onClick={() => router.push('/chat')}
                    />
                    <h1 className="min-w-0 flex-1 truncate text-2xl font-bold text-main">
                        <Trans>Recents</Trans>
                    </h1>
                </header>

                <div className="flex flex-wrap items-center gap-3 pb-4">
                    <Tabs value={tab} onChange={setTab} variant="subtle">
                        <Tab value="active">
                            <Trans>Active</Trans>
                        </Tab>
                        <Tab value="shared">
                            <Trans>Shared</Trans>
                        </Tab>
                        <Tab value="archived">
                            <Trans>Archived</Trans>
                        </Tab>
                    </Tabs>
                    <div className="ml-auto flex items-center gap-2">
                        {searching ? (
                            <div className="flex h-8 w-48 items-center rounded-full bg-lightBg px-3 text-main md:w-60">
                                <SearchIcon width={16} height={16} className="shrink-0" />
                                <SearchInput
                                    className="h-8"
                                    autoFocus
                                    aria-label={t`Search chats`}
                                    placeholder={t`Search chats`}
                                    value={query}
                                    onChange={(ev) => setQuery(ev.currentTarget.value)}
                                    onClear={() => setQuery('')}
                                    onKeyDown={(ev) => {
                                        if (ev.key === 'Escape') closeSearch();
                                    }}
                                    onBlur={() => {
                                        if (!query) setSearching(false);
                                    }}
                                />
                            </div>
                        ) : (
                            <IconButton
                                icon={SearchIcon}
                                label={t`Search chats`}
                                className="text-main"
                                onClick={() => setSearching(true)}
                            />
                        )}
                        <ActionButton size="sm" onClick={() => router.push('/chat')}>
                            <Trans>New session</Trans>
                        </ActionButton>
                    </div>
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 md:px-8">
                <div className="pb-10">
                    {tab === 'active' ? (
                        <RecentsList
                            rows={active.data?.map((s) => ({
                                key: s.sessionId,
                                sessionId: s.sessionId,
                                title: s.title,
                                time: s.updatedAt,
                            }))}
                            error={Boolean(active.isError && active.data === undefined && !active.isFetching)}
                            onRetry={() => void active.refetch()}
                            query={query}
                            empty={empty(t`No chats yet.`)}
                            hasMore={Boolean(active.hasNextPage)}
                            isLoadingMore={active.isFetchingNextPage}
                            onLoadMore={() => void active.fetchNextPage()}
                            onSelect={openSession}
                        />
                    ) : tab === 'archived' ? (
                        <RecentsList
                            rows={archived.data?.map((s) => ({
                                key: s.sessionId,
                                sessionId: s.sessionId,
                                title: s.title,
                                time: s.updatedAt,
                            }))}
                            error={Boolean(archived.isError && archived.data === undefined && !archived.isFetching)}
                            onRetry={() => void archived.refetch()}
                            query={query}
                            empty={empty(t`No archived chats.`)}
                            hasMore={Boolean(archived.hasNextPage)}
                            isLoadingMore={archived.isFetchingNextPage}
                            onLoadMore={() => void archived.fetchNextPage()}
                            onSelect={openSession}
                        />
                    ) : (
                        <RecentsList
                            rows={shares.data?.map((share) => ({
                                key: share.shareId,
                                sessionId: share.sessionId,
                                title: share.title,
                                time: share.createdAt,
                            }))}
                            error={Boolean(shares.isError && shares.data === undefined && !shares.isFetching)}
                            onRetry={() => void shares.refetch()}
                            query={query}
                            empty={empty(t`Chats you share will appear here.`)}
                            onSelect={openSession}
                        />
                    )}
                </div>
            </div>
        </div>
    );
});
