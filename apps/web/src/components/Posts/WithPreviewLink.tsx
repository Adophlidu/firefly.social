import { memo, type ReactNode } from 'react';

import { Link } from '#/components/Link.js';
import { openPreviewMediaModal } from '#/controllers/openPreviewMediaModal.js';
import { getPostImageUrl } from '#/helpers/getPostImageUrl.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { useIsPostDetailPage } from '#/hooks/post/useIsPostDetailPage.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface WithPreviewLinkProps {
    post: Post;
    index: number;
    disablePreview?: boolean;
    children: ReactNode;
    useModal?: boolean;
    prefetch?: boolean;
    /** Accessible name for the link when the media inside has no alt text of its own. */
    ariaLabel?: string;
}

export const WithPreviewLink = memo<WithPreviewLinkProps>(function WithPreviewLink({
    disablePreview = false,
    children,
    post,
    index,
    useModal = false,
    prefetch = false,
    ariaLabel,
}) {
    const isPostPage = useIsPostDetailPage();

    const openPreviewModal = () => {
        openPreviewMediaModal({
            post,
            index,
            source: post.source,
        });
    };

    return !disablePreview && !useModal ? (
        <Link
            className="rounded outline-none focus-visible:ring-2 focus-visible:ring-highlight"
            prefetch={prefetch}
            href={getPostImageUrl(post, index, isPostPage)}
            scroll={false}
            onClick={stopPropagation}
            aria-label={ariaLabel}
        >
            {children}
        </Link>
    ) : (
        <span
            onClick={(event) => {
                event.stopPropagation();
                if (disablePreview) return;
                openPreviewModal();
            }}
        >
            {children}
        </span>
    );
});
