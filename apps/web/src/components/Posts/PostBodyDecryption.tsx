'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { LockIcon } from '@dimensiondev/icons/LockIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { PostBodyContent, type PostBodyContentProps } from '#/components/Posts/PostBodyContent.js';
import { useDecryptPost } from '#/hooks/useDecryptPost.js';

export const PostBodyDecryption = memo(function PostBodyDecryption({ ref, ...props }: PostBodyContentProps) {
    const isMedium = useIsMedium('max');

    const [{ loading, value: decryptedPost }, decryptPost] = useDecryptPost(props.post);
    if (decryptedPost) return <PostBodyContent {...props} post={decryptedPost} ref={ref} />;

    const noLeftPadding = props.isDetail || isMedium || props.disablePadding;

    return (
        <div
            className={cn({
                'mb-2': !props.isQuote,
                'mt-2': !props.isQuote && !!noLeftPadding,
                'mt-[var(--post-body-offset,-0.75rem)] pl-[var(--post-indent,52px)]': !noLeftPadding,
            })}
            ref={ref}
        >
            <div
                className={cn(
                    'flex items-center justify-between rounded-lg border-primaryMain px-3 py-[6px] text-medium',
                    {
                        border: !props.isQuote,
                    },
                )}
            >
                <div className="flex items-center gap-1">
                    <LockIcon width={16} height={16} />
                    {loading ? <Trans>Post is decrypting...</Trans> : <Trans>Post has been encrypted</Trans>}
                </div>
                {!loading && props.post.canDecrypt ? (
                    <ClickableButton onClick={decryptPost} className="text-highlight">
                        <Trans>Decrypt</Trans>
                    </ClickableButton>
                ) : null}
            </div>
        </div>
    );
});
