import { FireflyPlatform } from '@dimensiondev/enums';
import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { Trans } from '@lingui/react/macro';
import { useMutation } from '@tanstack/react-query';

import { Link } from '#/esm/Link.js';
import { enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { resolveTokenBookmarkId } from '#/helpers/resolveTokenBookmarkId.js';
import { useHasBookmarked } from '#/hooks/useHasBookmarked.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { fireflyBookmarkProvider } from '#/providers/firefly/Bookmark.js';
import {
    captureBookmarkTokenViewEvent,
    captureTokenBookmarkClickEvent,
} from '#/providers/telemetry/captureTokenEvent.js';
import type { BookmarkTokenOptions } from '#/providers/types/Bookmark.js';

/**
 * Bookmark toggle for a token, shared by the header button and the more menu.
 * `propBookmarked` (list rows already know they are bookmarked) disables the
 * lookup query.
 */
export function useToggleTokenBookmark(options: BookmarkTokenOptions, propBookmarked?: boolean) {
    const isLogin = useIsLogin();

    const bookmarkContentId = resolveTokenBookmarkId(options);
    const query = useHasBookmarked(FireflyPlatform.Token, bookmarkContentId, undefined, propBookmarked !== undefined);
    const bookmarked = propBookmarked || query.data;

    const { isPending, mutate } = useMutation({
        mutationKey: ['bookmark-token', bookmarkContentId, isLogin],
        mutationFn: async (bookmarked: boolean) => {
            if (!isLogin) return;
            if (bookmarked) {
                await fireflyBookmarkProvider.unbookmarkToken(options);
                enqueueSuccessMessage(<Trans>Token removed from your Bookmarks.</Trans>);
            } else {
                await fireflyBookmarkProvider.bookmarkToken(options);
                enqueueSuccessMessage(
                    <Trans>
                        Token added to your Bookmarks.{' '}
                        <Link
                            href="/bookmarks/tokens"
                            className="underline"
                            onClick={() => captureBookmarkTokenViewEvent('toast_view')}
                        >
                            View
                        </Link>
                    </Trans>,
                );
            }
        },
        onError: (error) => {
            enqueueErrorMessage(
                bookmarked ? (
                    <Trans>Failed to remove from Bookmarks. {error.message}</Trans>
                ) : (
                    <Trans>Failed to add to Bookmarks. {error.message}</Trans>
                ),
                { icon: <AlertCircleIcon variant="filled" color="#ff3545" className="size-6 text-white" /> },
            );
        },
    });

    return {
        bookmarked: !!bookmarked,
        isPending,
        toggleBookmark: () => {
            mutate(!!bookmarked);
            captureTokenBookmarkClickEvent();
        },
    };
}
